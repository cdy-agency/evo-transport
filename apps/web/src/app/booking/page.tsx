'use client';

import { useEffect, useMemo, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { format, startOfDay } from 'date-fns';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Calendar } from '@/components/ui/calendar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  ArrowLeft,
  Bus,
  Car,
  Clock,
  Users,
  Calendar as CalendarIcon,
  MapPin,
  Mail,
  User,
  Phone,
  ChevronRight,
  AlertTriangle,
} from 'lucide-react';
import { Accessibility } from 'lucide-react';

import { useAuth } from '@/lib/auth/auth-context';
import {
  useCreateBooking,
  useShuttleDayAvailability,
  mapFormToBookingRequest,
  buildPassengerDetails,
} from '@/hooks/useBooking';
import { usePricingSettings } from '@/hooks/usePricingSettings';
import { toast } from '@/components/ui/toast';
import { cn } from '@/utils/utils';
import type { SearchResult } from '@/types/search.types';
import { getRouteDistance, isLongDistance } from '@/lib/mock-data';
import {
  LongDistanceBookingContext,
  LongDistanceRequestModal,
} from '@/components/booking/Longdistancerequestmodal';
import { Header } from '@/components/landing/Header';
import type { SelectedRouteStored } from '@/types/selected-route.types';
import {
  hydrateBookingDraft,
  createDefaultBookingDraft,
  MIN_ADULTS,
} from '@/lib/booking/booking-draft';
import {
  maxPassengersForService,
  rideModeLabel,
  serviceLabel,
} from '@/lib/booking/service-types';
import { perPersonDisplayPrice, totalTripPrice } from '@/lib/booking/route-pricing';
import type { RideMode, ServiceType } from '@/lib/booking/service-types';
import { useGreenbusLaunchPricing } from '@/hooks/useGreenbusLaunchPricing';
import { calendarDateToIso } from '@/lib/booking/brussels-pricing-time';
import { quoteGreenbusLaunch } from '@/lib/booking/greenbus-launch-pricing';
import { GreenbusConfigurationPicker } from '@/components/booking/GreenbusConfigurationPicker';
import {
  fixedHoursForConfiguration,
  listGreenbusBookableConfigurations,
} from '@/lib/booking/greenbus-configurations';
import {
  clampWeekdayServiceEnd,
  defaultWeekdayServiceEnd,
  hoursBetweenTimes,
} from '@/lib/booking/greenbus-service-times';
import { BookingShuttleCheckoutCard } from '@/components/booking/BookingShuttleCheckoutCard';
import { BookingSummaryPanel } from '@/components/booking/BookingSummaryPanel';
import { BookingPolicyConfirmModal } from '@/components/booking/BookingPolicyConfirmModal';
import { containerPadding } from '@/lib/constants/layout';
import {
  BOOKING_SECTION_IDS,
  scrollToBookingSection,
  type BookingFocusSection,
} from '@/lib/booking/scroll-to-booking-field';

const ALL_DAY_HOURS = Array.from(
  { length: 24 },
  (_, i) => `${String(i).padStart(2, '0')}:00`,
);

function toHourSlot(t: string): string {
  const h = parseInt(t.split(':')[0] ?? '0', 10);
  if (Number.isNaN(h)) return '09:00';
  return `${String(Math.min(23, Math.max(0, h))).padStart(2, '0')}:00`;
}

function BookingPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const createBooking = useCreateBooking();

  const [selectedRoute, setSelectedRoute] = useState<SelectedRouteStored | null>(null);
  const isLoading =
    selectedRoute === null &&
    !searchParams.get('fromLocation') &&
    typeof window !== 'undefined' &&
    !sessionStorage.getItem('selectedRoute');

  const [tripType, setTripType] = useState<'ONE_WAY' | 'ROUND_TRIP'>(
    createDefaultBookingDraft().tripType,
  );
  const [departureDate, setDepartureDate] = useState<Date>(
    createDefaultBookingDraft().departureDate,
  );
  const [returnDate, setReturnDate] = useState<Date>(
    createDefaultBookingDraft().returnDate,
  );
  const [departureTime, setDepartureTime] = useState(
    createDefaultBookingDraft().departureTime,
  );
  const [returnTime, setReturnTime] = useState(createDefaultBookingDraft().returnTime);
  const [serviceEndTime, setServiceEndTime] = useState('14:00');
  const [greenbusRuleId, setGreenbusRuleId] = useState<string | null>(null);

  const [adults, setAdults] = useState(createDefaultBookingDraft().adults);
  const [children, setChildren] = useState(createDefaultBookingDraft().children);
  const [wheelchairCount, setWheelchairCount] = useState(
    createDefaultBookingDraft().wheelchairCount,
  );

  const [guestInfo, setGuestInfo] = useState({
    email: '',
    name: '',
    phone: '',
  });
  const [guestErrors, setGuestErrors] = useState({ email: '', phone: '' });

  useEffect(() => {
    if (!user) return;
    setGuestInfo((prev) => ({
      email: prev.email || user.email || '',
      name:
        prev.name || [user.firstName, user.lastName].filter(Boolean).join(' ').trim(),
      phone: prev.phone || user.phone || '',
    }));
  }, [user]);

  // Long distance modal
  const [ldModalOpen, setLdModalOpen] = useState(false);
  const [policyModalOpen, setPolicyModalOpen] = useState(false);
  const [bookingFocusHighlight, setBookingFocusHighlight] =
    useState<BookingFocusSection | null>(null);
  const [ldContext, setLdContext] = useState<LongDistanceBookingContext | null>(null);

  useEffect(() => {
    const fromLocation = searchParams.get('fromLocation');
    const toLocation = searchParams.get('toLocation');
    const price = searchParams.get('price');
    const distance = searchParams.get('distance');
    const duration = searchParams.get('duration');
    const currency = searchParams.get('currency');

    if (fromLocation && toLocation && price) {
      const routeFromParams: SelectedRouteStored = {
        fromLocation,
        toLocation,
        fromCity: searchParams.get('fromCity') ?? '',
        toCity: searchParams.get('toCity') ?? '',
        fromCode: '',
        toCode: '',
        distance: distance ? Number(distance) : 0,
        shuttle: {
          id: 'map-booking',
          provider: 'ECO Transport',
          vehicleType: 'Shuttle',
          departureTime: '09:00',
          arrivalTime: '',
          duration: duration ?? '',
          price: Number(price),
          currency: currency ?? 'EUR',
          availableSeats: 12,
          amenities: [],
          distance: distance ? Number(distance) : 0,
          fromCity: searchParams.get('fromCity') ?? '',
        },
      };
      setTimeout(() => {
        setSelectedRoute(routeFromParams);
      }, 0);
      return;
    }

    // ── Priority 2: sessionStorage (from Hero + SearchResultsModal) ──────
    const stored = sessionStorage.getItem('selectedRoute');
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as SelectedRouteStored;
        setTimeout(() => {
          setSelectedRoute(parsed);
          const draft = hydrateBookingDraft(parsed);
          if (draft.tripType) setTripType(draft.tripType);
          if (draft.departureDate) setDepartureDate(draft.departureDate);
          if (draft.returnDate) setReturnDate(draft.returnDate);
          if (draft.departureTime) {
            setDepartureTime(toHourSlot(draft.departureTime));
          } else if (parsed.shuttle?.departureTime) {
            setDepartureTime(toHourSlot(parsed.shuttle.departureTime));
          }
          if (draft.returnTime) setReturnTime(toHourSlot(draft.returnTime));
          if (draft.adults != null) setAdults(draft.adults);
          if (draft.children != null) setChildren(draft.children);
          if (draft.wheelchairCount != null) {
            setWheelchairCount(draft.wheelchairCount);
          }
          if (draft.greenbusRuleId) {
            setGreenbusRuleId(draft.greenbusRuleId);
          }
        }, 0);
      } catch {
        router.push('/');
        return;
      }
    } else {
      router.push('/');
      return;
    }
  }, [router, searchParams]);

  const totalPassengers = adults + children;
  const serviceType: ServiceType = selectedRoute?.serviceType ?? 'SHUTTLE_BUS';
  const rideMode: RideMode | undefined =
    serviceType === 'DOOR2GATE' ? (selectedRoute?.rideMode ?? 'PRIVATE') : undefined;
  const maxPassengers = maxPassengersForService(serviceType, rideMode);
  const isDoor2Gate = serviceType === 'DOOR2GATE';
  const isPrivateCar = isDoor2Gate && rideMode === 'PRIVATE';
  const isSharedGreentaxi = isDoor2Gate && rideMode === 'SHARED';
  const fareLabel = isPrivateCar
    ? 'per vehicle'
    : isSharedGreentaxi
      ? 'per person'
      : 'per trip';

  useEffect(() => {
    if (totalPassengers > maxPassengers) {
      const allowedChildren = Math.max(0, maxPassengers - adults);
      setChildren(allowedChildren);
    }
    if (adults < MIN_ADULTS) {
      setAdults(MIN_ADULTS);
    }
  }, [adults, children, totalPassengers, maxPassengers]);

  const clampedWheelchair = Math.min(wheelchairCount, totalPassengers);
  const passengerDetails = buildPassengerDetails({
    adults,
    children,
    wheelchairCount: clampedWheelchair > 0 ? clampedWheelchair : 0,
  });

  // Resolve distance: prefer the value stored from search, fallback to mock lookup
  const routeDistance = (() => {
    if (selectedRoute?.distance && selectedRoute.distance > 0)
      return selectedRoute.distance;
    if (selectedRoute?.fromCode && selectedRoute?.toCode) {
      return getRouteDistance(selectedRoute.fromCode, selectedRoute.toCode);
    }
    return (selectedRoute?.shuttle as any)?.distance ?? 0;
  })();

  const isLongDistanceRoute = isLongDistance(routeDistance);

  const departureDateIso = calendarDateToIso(departureDate);
  const returnDateIso =
    tripType === 'ROUND_TRIP' ? calendarDateToIso(returnDate) : undefined;

  const { data: pricing } = usePricingSettings({
    departureDateIso,
    departureTime,
    serviceType,
    rideMode,
  });
  const { data: greenbusRules } = useGreenbusLaunchPricing();
  const { data: shuttleAvailability } = useShuttleDayAvailability(
    departureDateIso,
    serviceType === 'SHUTTLE_BUS',
  );

  const shuttleDayFull =
    serviceType === 'SHUTTLE_BUS' &&
    shuttleAvailability != null &&
    !shuttleAvailability.available;

  const busConfigurations = useMemo(() => {
    if (serviceType !== 'SHUTTLE_BUS' || !greenbusRules?.length) return [];
    return listGreenbusBookableConfigurations(greenbusRules, departureDateIso);
  }, [serviceType, greenbusRules, departureDateIso]);

  const selectedBusConfig = useMemo(
    () => busConfigurations.find((c) => c.ruleId === greenbusRuleId) ?? null,
    [busConfigurations, greenbusRuleId],
  );

  const bookedHours = useMemo(() => {
    if (!selectedBusConfig) return 0;
    if (selectedBusConfig.dayKind === 'weekend') {
      return fixedHoursForConfiguration(selectedBusConfig);
    }
    return hoursBetweenTimes(departureTime, serviceEndTime);
  }, [selectedBusConfig, departureTime, serviceEndTime]);

  const applyPackageSelection = (config: (typeof busConfigurations)[0]) => {
    setGreenbusRuleId(config.ruleId);
    if (config.dayKind === 'weekend') {
      return;
    }
    if (config.timeStart && config.timeEnd) {
      const from = config.timeStart.slice(0, 5);
      setDepartureTime(from);
      setServiceEndTime(
        defaultWeekdayServiceEnd(from, config.timeEnd, config.maxBookableHours),
      );
    }
  };

  useEffect(() => {
    if (serviceType !== 'SHUTTLE_BUS') return;
    if (busConfigurations.length === 0) {
      setGreenbusRuleId(null);
      return;
    }
    const stillValid = busConfigurations.some((c) => c.ruleId === greenbusRuleId);
    if (!stillValid) {
      applyPackageSelection(busConfigurations[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceType, busConfigurations]);

  const greenbusQuote =
    serviceType === 'SHUTTLE_BUS' &&
    bookedHours > 0 &&
    greenbusRuleId &&
    selectedBusConfig
      ? {
          departureDateIso,
          departureDate,
          departureTime,
          returnDateIso,
          returnDate: tripType === 'ROUND_TRIP' ? returnDate : undefined,
          returnTime: tripType === 'ROUND_TRIP' ? returnTime : undefined,
          tripType,
          bookedHours,
          selectedRuleId: greenbusRuleId,
        }
      : undefined;

  const launchQuote = useMemo(() => {
    if (!greenbusRules?.length || !greenbusQuote) return null;
    return quoteGreenbusLaunch(greenbusRules, greenbusQuote);
  }, [greenbusRules, greenbusQuote]);

  const unitPrice = (() => {
    if (!selectedRoute) return 0;
    if (launchQuote) return launchQuote.price;
    const fromPricing = perPersonDisplayPrice(routeDistance, pricing, {
      serviceType,
      rideMode,
      greenbusRules,
      greenbusQuote,
    });
    if (fromPricing > 0) return fromPricing;
    if (serviceType !== 'SHUTTLE_BUS') {
      return selectedRoute.shuttle.price ?? 0;
    }
    return 0;
  })();

  const totalPrice = totalTripPrice(unitPrice, totalPassengers, {
    serviceType,
    rideMode,
    pricing,
    distanceKm: routeDistance,
    greenbusRules,
    greenbusQuote,
  });

  const displayCurrency = pricing?.currency ?? 'EUR';

  const validateContact = ():
    | { ok: true }
    | { ok: false; field: 'email' | 'phone' } => {
    const errors = { email: '', phone: '' };
    const email = guestInfo.email?.trim();
    if (!email) {
      errors.email = 'Email is required for booking notifications';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      errors.email = 'Please enter a valid email';
    }
    if (!guestInfo.phone?.trim()) errors.phone = 'Phone number is required';
    setGuestErrors(errors);
    if (errors.email) return { ok: false, field: 'email' };
    if (errors.phone) return { ok: false, field: 'phone' };
    return { ok: true };
  };

  const focusInvalidSection = (section: BookingFocusSection, focusInputId?: string) => {
    setBookingFocusHighlight(section);
    scrollToBookingSection(section, { focusInputId });
  };

  const executeBooking = () => {
    if (!selectedRoute) return;

    const commonData = {
      tripType:
        tripType === 'ONE_WAY' ? 'oneWay' : ('roundTrip' as 'oneWay' | 'roundTrip'),
      fromLocation: selectedRoute.fromLocation,
      toLocation: selectedRoute.toLocation,
      fromCode: selectedRoute.fromCode ?? '',
      toCode: selectedRoute.toCode ?? '',
      fromCity: selectedRoute.fromCity,
      toCity: selectedRoute.toCity,
      fromLatitude: selectedRoute.fromLatitude,
      fromLongitude: selectedRoute.fromLongitude,
      toLatitude: selectedRoute.toLatitude,
      toLongitude: selectedRoute.toLongitude,
      departureDate,
      returnDate: tripType === 'ROUND_TRIP' ? returnDate : undefined,
      departureTime,
      returnTime: tripType === 'ROUND_TRIP' ? returnTime : undefined,
      passengerDetails,
      price: totalPrice,
      currency: displayCurrency,
      serviceType,
      ...(rideMode && { rideMode }),
      ...(serviceType === 'SHUTTLE_BUS' &&
        greenbusRuleId &&
        launchQuote && {
          greenbusPricingRuleId: greenbusRuleId,
          bookedServiceHours: bookedHours,
          pricingPackageLabel: launchQuote.matchedLabel ?? undefined,
        }),
    };

    const contactInfo = {
      email: guestInfo.email.trim(),
      name: guestInfo.name || undefined,
      phone: guestInfo.phone,
    };

    if (isLongDistanceRoute) {
      // Open the modal — it handles the API call after user writes their message
      setLdContext({
        ...commonData,
        distance: routeDistance,
        totalPassengers,
        wheelchairCount: clampedWheelchair,
        guestEmail: contactInfo.email,
        guestName: contactInfo.name,
        guestPhone: contactInfo.phone,
      });
      setLdModalOpen(true);
      return;
    }

    // Normal route — book directly
    createBooking.mutate(mapFormToBookingRequest(commonData, contactInfo), {
      onSuccess: (response) => {
        sessionStorage.removeItem('selectedRoute');
        router.push(`/booking/success?ref=${response.bookingReference}`);
      },
    });
  };

  const handleBooking = () => {
    if (!selectedRoute) return;
    setBookingFocusHighlight(null);

    if (shuttleDayFull) {
      toast.error(
        'No buses available',
        `All Greenbus vehicles are booked for ${format(departureDate, 'PPP')}.`,
      );
      focusInvalidSection('package');
      return;
    }

    const busPackageInvalid =
      serviceType === 'SHUTTLE_BUS' &&
      greenbusRules?.length &&
      (!greenbusRuleId || !launchQuote || bookedHours <= 0);

    if (busPackageInvalid) {
      toast.error(
        'Choose a bus package',
        'Select a price package for this date and departure time.',
      );
      focusInvalidSection('package');
      return;
    }

    if (totalPassengers < 1) {
      toast.error('Add at least one passenger', '');
      focusInvalidSection('passengers');
      return;
    }
    if (totalPassengers > maxPassengers) {
      toast.error(
        'Passenger limit reached',
        `You can book up to ${maxPassengers} passengers for this service.`,
      );
      focusInvalidSection('passengers');
      return;
    }

    const contact = validateContact();
    if (!contact.ok) {
      const inputId =
        serviceType === 'SHUTTLE_BUS'
          ? contact.field === 'email'
            ? 'checkout-email'
            : 'checkout-phone'
          : contact.field === 'email'
            ? 'email'
            : 'phone';
      toast.error(
        'Contact details required',
        contact.field === 'email'
          ? 'Enter a valid email address.'
          : 'Enter your phone number.',
      );
      focusInvalidSection('contact', inputId);
      return;
    }

    setPolicyModalOpen(true);
  };

  const handlePolicyConfirmed = () => {
    setPolicyModalOpen(false);
    executeBooking();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
      </div>
    );
  }

  if (!selectedRoute) return null;

  const { fromLocation, toLocation, shuttle } = selectedRoute;

  return (
    <>
      <div className="min-h-screen bg-gradient-to-b from-muted/50 via-background to-muted/30 booking-page">
        <Header />
        <main
          className={cn(
            'mx-auto w-full max-w-7xl',
            containerPadding.default,
            'pt-5 pb-12 sm:pb-16 mt-[4.25rem] sm:mt-[5rem]',
          )}
        >
          <Link
            href="/"
            className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to search
          </Link>
          <header className="mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Complete your booking
            </h1>
            <p className="text-muted-foreground mt-1 text-sm sm:text-base">
              {serviceType === 'SHUTTLE_BUS'
                ? 'Package, travellers, contact — then confirm on the right.'
                : 'Trip details and contact, then confirm.'}
            </p>
          </header>

          {/* Long-distance awareness banner */}
          {isLongDistanceRoute && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200  bg-amber-50  px-5 py-4"
            >
              <AlertTriangle className="h-5 w-5 text-amber-500 mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold text-header-bg text-flibco-body">
                  Long Distance Route — {routeDistance} km
                </p>
                <p className="text-chart-1 text-flibco-sm mt-0.5">
                  Fill in your details below, then click{' '}
                  <strong>Confirm &amp; Book</strong>. A popup will appear where you can
                  describe your requirements — our team will then contact you to confirm
                  pricing and availability.
                </p>
              </div>
            </motion.div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid lg:grid-cols-[1fr_minmax(280px,360px)] gap-6 lg:gap-8 xl:gap-10 items-start"
          >
            <div className="min-w-0">
              {serviceType === 'SHUTTLE_BUS' && shuttleDayFull ? (
                <div className="mb-4 flex gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                  <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                  <p>
                    All {shuttleAvailability?.capacity ?? 2} Greenbus vehicles are
                    already booked on {format(departureDate, 'EEE, d MMM yyyy')}. Please
                    choose another date.
                  </p>
                </div>
              ) : null}
              {serviceType === 'SHUTTLE_BUS' &&
              shuttleAvailability &&
              !shuttleDayFull ? (
                <p className="mb-4 text-xs text-muted-foreground">
                  {shuttleAvailability.remainingBuses ??
                    shuttleAvailability.remainingSpots}{' '}
                  of {shuttleAvailability.capacity} bus
                  {shuttleAvailability.capacity === 1 ? '' : 'es'} still available on
                  this date.
                </p>
              ) : null}
              {serviceType === 'SHUTTLE_BUS' ? (
                <BookingShuttleCheckoutCard
                  fromLocation={fromLocation}
                  toLocation={toLocation}
                  routeDistance={routeDistance}
                  departureDate={departureDate}
                  onDepartureDateChange={(d) => {
                    setDepartureDate(d);
                    if (returnDate < d) setReturnDate(d);
                  }}
                  busConfigurations={busConfigurations}
                  displayCurrency={displayCurrency}
                  greenbusRuleId={greenbusRuleId}
                  onSelectPackage={(ruleId) => {
                    const config = busConfigurations.find((c) => c.ruleId === ruleId);
                    if (config) applyPackageSelection(config);
                  }}
                  departureTime={departureTime}
                  onDepartureTimeChange={(t) => {
                    setDepartureTime(t);
                    if (
                      selectedBusConfig?.dayKind === 'weekday' &&
                      selectedBusConfig.timeEnd
                    ) {
                      setServiceEndTime((prev) =>
                        clampWeekdayServiceEnd(
                          t,
                          prev,
                          selectedBusConfig.timeEnd!,
                          selectedBusConfig.maxBookableHours,
                        ),
                      );
                    }
                  }}
                  serviceEndTime={serviceEndTime}
                  onServiceEndTimeChange={setServiceEndTime}
                  adults={adults}
                  onAdultsChange={setAdults}
                  children={children}
                  onChildrenChange={setChildren}
                  wheelchairCount={wheelchairCount}
                  onWheelchairChange={setWheelchairCount}
                  maxPassengers={maxPassengers}
                  totalPassengers={totalPassengers}
                  user={user}
                  guestInfo={guestInfo}
                  onGuestInfoChange={setGuestInfo}
                  guestErrors={guestErrors}
                  onClearGuestError={(field) => {
                    setGuestErrors((p) => ({ ...p, [field]: '' }));
                    setBookingFocusHighlight(null);
                  }}
                  focusHighlight={bookingFocusHighlight}
                  onDismissFocusHighlight={() => setBookingFocusHighlight(null)}
                />
              ) : (
                <div className="space-y-6">
                  {/* Selected service */}
                  <Card className="rounded-2xl border-0 shadow-md ring-1 ring-border/60">
                    <CardHeader>
                      <CardTitle>
                        {isDoor2Gate ? 'Selected car service' : 'Selected Shuttle'}
                      </CardTitle>
                      <CardDescription>
                        {isDoor2Gate
                          ? 'Door-to-door car transfer for your trip'
                          : "You've selected the following shuttle"}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-start gap-4 p-4 bg-muted/50 rounded-lg">
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          {isDoor2Gate ? (
                            <Car className="h-6 w-6 text-primary" />
                          ) : (
                            <Bus className="h-6 w-6 text-primary" />
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between items-start">
                            <div>
                              <h3 className="font-bold text-2xl">{shuttle.provider}</h3>
                              <p className="text-flibco-body text-muted-foreground">
                                {shuttle.vehicleType}
                                {isDoor2Gate && rideMode && (
                                  <span className="block text-flibco-sm mt-0.5">
                                    {serviceLabel(serviceType)} ·{' '}
                                    {rideModeLabel(rideMode)}
                                  </span>
                                )}
                              </p>
                            </div>
                            <div className="text-right">
                              <div className="text-2xl font-bold text-primary">
                                {unitPrice.toLocaleString()} {displayCurrency}
                              </div>
                              <div className="text-flibco-sm text-muted-foreground">
                                {fareLabel}
                                {launchQuote?.matchedLabel ? (
                                  <span className="block text-flibco-sm mt-0.5 opacity-80">
                                    Launch price · {launchQuote.matchedLabel} · Brussels
                                    time · excl. VAT
                                  </span>
                                ) : routeDistance > 0 && pricing ? (
                                  <span className="block text-flibco-sm mt-0.5 opacity-80">
                                    {pricing.season.charAt(0)}
                                    {pricing.season.slice(1).toLowerCase()} rate ·{' '}
                                    {pricing.effectivePricePerKm} {displayCurrency}/km ·{' '}
                                    {routeDistance} km
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 mt-3 text-flibco-body">
                            <MapPin className="h-4 w-4 text-primary" />
                            <span>{fromLocation}</span>
                            <ChevronRight className="h-4 w-4 text-muted-foreground" />
                            <MapPin className="h-4 w-4 text-primary" />
                            <span>{toLocation}</span>
                          </div>

                          {routeDistance > 0 && (
                            <div className="mt-1.5 flex items-center gap-2 text-flibco-sm text-muted-foreground">
                              <span>{routeDistance} km</span>
                              {isLongDistanceRoute && (
                                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                                  <AlertTriangle className="h-3 w-3" /> Long distance
                                </span>
                              )}
                            </div>
                          )}

                          <div className="flex flex-wrap gap-2 mt-3">
                            {shuttle.amenities?.map((amenity: string) => (
                              <span
                                key={amenity}
                                className="text-flibco-sm bg-background px-2 py-1 rounded border border-border"
                              >
                                {amenity}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Contact info */}
                  <Card
                    id={BOOKING_SECTION_IDS.contact}
                    className={cn(
                      'border-2 border-primary/20 scroll-mt-24 transition-shadow',
                      bookingFocusHighlight === 'contact' &&
                        'ring-2 ring-destructive/40 shadow-sm',
                    )}
                  >
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        {user ? 'Contact for this booking' : 'Your Information'}
                        <span className="text-flibco-sm bg-destructive/10 text-destructive px-2 py-1 rounded-full">
                          Required
                        </span>
                      </CardTitle>
                      <CardDescription>
                        {user
                          ? 'Confirm where we should send booking updates. You can use a different email than your login.'
                          : 'Please provide your contact details.'}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div
                        className={cn(
                          'grid gap-4',
                          user ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2',
                        )}
                      >
                        <div className={user ? '' : ''}>
                          <Label
                            htmlFor="email"
                            className={cn(
                              'text-flibco-label mb-2 block',
                              guestErrors.email && 'text-destructive',
                            )}
                          >
                            {user ? 'Notification email' : 'Email Address'}{' '}
                            <span className="text-destructive">*</span>
                          </Label>
                          <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                              id="email"
                              type="email"
                              placeholder={user?.email ?? 'you@example.com'}
                              value={guestInfo.email}
                              onChange={(e) => {
                                setGuestInfo({
                                  ...guestInfo,
                                  email: e.target.value,
                                });
                                setGuestErrors((p) => ({ ...p, email: '' }));
                                setBookingFocusHighlight(null);
                              }}
                              className={cn(
                                'pl-10 h-14 text-flibco-body',
                                guestErrors.email &&
                                  'border-destructive focus-visible:ring-destructive',
                              )}
                            />
                          </div>
                          {user && (
                            <p className="text-flibco-sm text-muted-foreground mt-1">
                              Pre-filled from your account — change if you want
                              confirmations sent elsewhere.
                            </p>
                          )}
                          {guestErrors.email && (
                            <p className="text-flibco-sm text-destructive mt-1">
                              {guestErrors.email}
                            </p>
                          )}
                        </div>
                        {!user && (
                          <div>
                            <Label
                              htmlFor="name"
                              className="text-flibco-label mb-2 block"
                            >
                              Full Name (optional)
                            </Label>
                            <div className="relative">
                              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input
                                id="name"
                                type="text"
                                placeholder="John Doe"
                                value={guestInfo.name}
                                onChange={(e) =>
                                  setGuestInfo({
                                    ...guestInfo,
                                    name: e.target.value,
                                  })
                                }
                                className="pl-10 h-14 text-flibco-body"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                      {user && guestInfo.name === '' && (
                        <div>
                          <Label
                            htmlFor="name"
                            className="text-flibco-label mb-2 block"
                          >
                            Full Name (optional)
                          </Label>
                          <div className="relative">
                            <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                              id="name"
                              type="text"
                              placeholder="John Doe"
                              value={guestInfo.name}
                              onChange={(e) =>
                                setGuestInfo({ ...guestInfo, name: e.target.value })
                              }
                              className="pl-10 h-14 text-flibco-body"
                            />
                          </div>
                        </div>
                      )}
                      <div>
                        <Label
                          htmlFor="phone"
                          className={cn(
                            'text-flibco-label mb-2 block',
                            guestErrors.phone && 'text-destructive',
                          )}
                        >
                          Phone number <span className="text-destructive">*</span>
                        </Label>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="phone"
                            type="tel"
                            placeholder="+250 788 123 456"
                            value={guestInfo.phone}
                            onChange={(e) => {
                              setGuestInfo({ ...guestInfo, phone: e.target.value });
                              setGuestErrors((p) => ({ ...p, phone: '' }));
                              setBookingFocusHighlight(null);
                            }}
                            className={cn(
                              'pl-10 h-14 text-flibco-body',
                              guestErrors.phone &&
                                'border-destructive focus-visible:ring-destructive',
                            )}
                          />
                        </div>
                        {guestErrors.phone && (
                          <p className="text-flibco-sm text-destructive mt-1">
                            {guestErrors.phone}
                          </p>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  <Card
                    id={BOOKING_SECTION_IDS.passengers}
                    className={cn(
                      'scroll-mt-24 transition-shadow',
                      bookingFocusHighlight === 'passengers' &&
                        'ring-2 ring-destructive/40 shadow-sm',
                    )}
                  >
                    <CardHeader className="pb-3">
                      <CardTitle>Trip &amp; passengers</CardTitle>
                      <CardDescription>Times and travellers</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {isDoor2Gate ? (
                        <>
                          <div className="flex gap-3">
                            <Button
                              type="button"
                              variant={tripType === 'ONE_WAY' ? 'default' : 'outline'}
                              onClick={() => setTripType('ONE_WAY')}
                              className="flex-1 h-12 font-semibold"
                            >
                              One Way
                            </Button>
                            <Button
                              type="button"
                              variant={
                                tripType === 'ROUND_TRIP' ? 'default' : 'outline'
                              }
                              onClick={() => setTripType('ROUND_TRIP')}
                              className="flex-1 h-12 font-semibold"
                            >
                              Round Trip
                            </Button>
                          </div>
                          <div className="grid md:grid-cols-2 gap-4">
                            <div>
                              <Label className="text-flibco-label mb-2 block">
                                Departure date
                              </Label>
                              <Popover>
                                <PopoverTrigger asChild>
                                  <Button
                                    variant="outline"
                                    className="w-full h-12 justify-start font-normal"
                                  >
                                    <CalendarIcon className="mr-2 h-4 w-4 text-primary" />
                                    {format(departureDate, 'PPP')}
                                  </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                  <Calendar
                                    mode="single"
                                    selected={departureDate}
                                    onSelect={(d) => {
                                      if (d) {
                                        setDepartureDate(d);
                                        if (returnDate < d) setReturnDate(d);
                                      }
                                    }}
                                    disabled={(date) => date < startOfDay(new Date())}
                                    initialFocus
                                  />
                                </PopoverContent>
                              </Popover>
                            </div>
                            {tripType === 'ROUND_TRIP' && (
                              <div>
                                <Label className="text-flibco-label mb-2 block">
                                  Return date
                                </Label>
                                <Popover>
                                  <PopoverTrigger asChild>
                                    <Button
                                      variant="outline"
                                      className="w-full h-12 justify-start font-normal"
                                    >
                                      <CalendarIcon className="mr-2 h-4 w-4 text-primary" />
                                      {format(returnDate, 'PPP')}
                                    </Button>
                                  </PopoverTrigger>
                                  <PopoverContent className="w-auto p-0">
                                    <Calendar
                                      mode="single"
                                      selected={returnDate}
                                      onSelect={(d) => d && setReturnDate(d)}
                                      disabled={(date) =>
                                        date < startOfDay(departureDate)
                                      }
                                      initialFocus
                                    />
                                  </PopoverContent>
                                </Popover>
                              </div>
                            )}
                          </div>
                          <div className="grid md:grid-cols-2 gap-4">
                            <div>
                              <Label className="text-flibco-label mb-2 block">
                                Departure time
                              </Label>
                              <Select
                                value={departureTime}
                                onValueChange={setDepartureTime}
                              >
                                <SelectTrigger className="h-12">
                                  <Clock className="h-4 w-4 text-primary mr-2" />
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="max-h-60">
                                  {ALL_DAY_HOURS.map((t) => (
                                    <SelectItem key={t} value={t}>
                                      {t}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            {tripType === 'ROUND_TRIP' && (
                              <div>
                                <Label className="text-flibco-label mb-2 block">
                                  Return time
                                </Label>
                                <Select
                                  value={returnTime}
                                  onValueChange={setReturnTime}
                                >
                                  <SelectTrigger className="h-12">
                                    <Clock className="h-4 w-4 text-primary mr-2" />
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent className="max-h-60">
                                    {ALL_DAY_HOURS.map((t) => (
                                      <SelectItem key={t} value={t}>
                                        {t}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                            )}
                          </div>
                        </>
                      ) : null}

                      {/* Passengers */}
                      <div className="space-y-3">
                        <Label className="text-flibco-label block">Passengers</Label>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div>
                            <Label className="text-flibco-sm text-muted-foreground">
                              Adults
                            </Label>
                            <Select
                              value={adults.toString()}
                              onValueChange={(v) => {
                                setAdults(parseInt(v, 10));
                                setBookingFocusHighlight(null);
                              }}
                            >
                              <SelectTrigger className="h-14 mt-1 text-flibco-body">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {Array.from(
                                  { length: maxPassengers - MIN_ADULTS + 1 },
                                  (_, i) => MIN_ADULTS + i,
                                ).map((n) => (
                                  <SelectItem key={n} value={n.toString()}>
                                    {n}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-flibco-sm text-muted-foreground">
                              Children
                            </Label>
                            <Select
                              value={children.toString()}
                              onValueChange={(v) => {
                                setChildren(parseInt(v, 10));
                                setBookingFocusHighlight(null);
                              }}
                            >
                              <SelectTrigger className="h-14 mt-1 text-flibco-body">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {Array.from(
                                  {
                                    length: Math.max(0, maxPassengers - adults) + 1,
                                  },
                                  (_, i) => i,
                                ).map((n) => (
                                  <SelectItem key={n} value={n.toString()}>
                                    {n}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-flibco-sm text-muted-foreground flex items-center gap-1">
                              <Accessibility className="h-3.5 w-3.5" /> Wheelchair
                            </Label>
                            <Select
                              value={clampedWheelchair.toString()}
                              onValueChange={(v) => {
                                setWheelchairCount(
                                  Math.min(parseInt(v, 10), totalPassengers),
                                );
                                setBookingFocusHighlight(null);
                              }}
                            >
                              <SelectTrigger className="h-14 mt-1 text-flibco-body">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {Array.from({ length: totalPassengers + 1 }, (_, i) => (
                                  <SelectItem key={i} value={i.toString()}>
                                    {i}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>

            <div className="min-w-0 lg:max-w-[340px] w-full lg:w-auto mx-auto lg:mx-0">
              {serviceType === 'SHUTTLE_BUS' ? (
                <BookingSummaryPanel
                  serviceType={serviceType}
                  provider={shuttle.provider}
                  vehicleType={shuttle.vehicleType}
                  displayCurrency={displayCurrency}
                  unitPrice={unitPrice}
                  totalPrice={totalPrice}
                  fareLabel={fareLabel}
                  totalPassengers={totalPassengers}
                  wheelchairCount={clampedWheelchair}
                  departureTime={departureTime}
                  serviceEndTime={serviceEndTime}
                  bookedHours={bookedHours}
                  packageLabel={launchQuote?.matchedLabel}
                  isWeekdayPackage={selectedBusConfig?.dayKind === 'weekday'}
                  routeDistance={routeDistance}
                  isLongDistance={isLongDistanceRoute}
                  isPending={createBooking.isPending}
                  confirmDisabled={shuttleDayFull}
                  onConfirm={handleBooking}
                  isPrivateCar={isPrivateCar}
                  isSharedGreentaxi={isSharedGreentaxi}
                />
              ) : (
                <Card className="sticky top-24 rounded-2xl border-0 shadow-md ring-1 ring-border/60">
                  <CardHeader>
                    <CardTitle>Booking Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex justify-between text-flibco-body">
                        <span className="text-muted-foreground">Estimated fare</span>
                        <span>
                          {isPrivateCar || (!isDoor2Gate && !isSharedGreentaxi) ? (
                            <>
                              {unitPrice.toLocaleString()} Euro ({fareLabel})
                            </>
                          ) : (
                            <>
                              {unitPrice.toLocaleString()} Euro × {totalPassengers}
                            </>
                          )}
                        </span>
                      </div>
                      {isLongDistanceRoute && (
                        <p className="text-flibco-sm text-amber-600 dark:text-amber-400">
                          * Final price confirmed after team review
                        </p>
                      )}
                      <Separator />
                      <div className="flex justify-between font-bold text-2xl">
                        <span>Total</span>
                        <span className="text-primary">
                          {totalPrice.toLocaleString()} Euro
                        </span>
                      </div>
                    </div>

                    <div className="bg-muted/50 rounded-lg p-4 space-y-2 text-flibco-body">
                      <div className="flex items-center gap-2">
                        {isDoor2Gate ? (
                          <Car className="h-4 w-4 text-primary" />
                        ) : (
                          <Bus className="h-4 w-4 text-primary" />
                        )}
                        <span>
                          {shuttle.provider} · {shuttle.vehicleType}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-primary" />
                        <span>Departure: {departureTime}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-primary" />
                        <span>
                          {totalPassengers} passenger
                          {totalPassengers !== 1 ? 's' : ''}
                          {clampedWheelchair > 0 &&
                            ` (${clampedWheelchair} wheelchair)`}
                        </span>
                      </div>
                      <p className="text-flibco-sm text-muted-foreground">
                        Max {maxPassengers} passengers for this service.
                      </p>
                      {routeDistance > 0 && (
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-primary" />
                          <span>{routeDistance} km</span>
                          {isLongDistanceRoute && (
                            <span className="text-amber-600 dark:text-amber-400 text-flibco-sm font-medium">
                              Long distance
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {isLongDistanceRoute && (
                      <div className="rounded-lg bg-amber-50 border-amber-200 p-3 text-flibco-sm text-chart-3 space-y-1">
                        <p className="font-bold">What happens next?</p>
                        <p>1. Click Confirm &amp; Book below</p>
                        <p>2. Describe your requirements in the popup</p>
                        <p>3. Team contacts you (2–4 hrs)</p>
                        <p>4. Booking confirmed ✓</p>
                      </div>
                    )}
                  </CardContent>
                  <CardFooter>
                    <Button
                      size="lg"
                      className="w-full h-16 text-flibco-cta font-bold"
                      onClick={handleBooking}
                      disabled={createBooking.isPending}
                    >
                      {createBooking.isPending ? 'Processing...' : 'Confirm & Book'}
                    </Button>
                  </CardFooter>
                </Card>
              )}
            </div>
          </motion.div>
        </main>
      </div>

      <BookingPolicyConfirmModal
        open={policyModalOpen}
        onOpenChange={setPolicyModalOpen}
        onConfirmed={handlePolicyConfirmed}
        isSubmitting={createBooking.isPending}
      />

      {/* Long distance popup — only mounts when isLongDistanceRoute and user clicks Confirm & Book */}
      <LongDistanceRequestModal
        isOpen={ldModalOpen}
        onClose={() => setLdModalOpen(false)}
        context={ldContext}
      />
    </>
  );
}

export default function BookingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
        </div>
      }
    >
      <BookingPageInner />
    </Suspense>
  );
}
