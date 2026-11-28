'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import Link from 'next/link';

// Icons
import {
  ArrowLeft,
  Bus,
  Car,
  Calendar,
  Clock,
  MapPin,
  Users,
  Mail,
  Phone,
  User,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock3,
  MessageSquare,
  Send,
  Download,
  Printer,
  Loader2,
} from 'lucide-react';

// Shadcn UI Components
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

// Hooks & API
import { useAuth } from '@/lib/auth/auth-context';
import { bookingApi } from '@/lib/api/booking.api';

import {
  useBookingMessages,
  useSendAdminMessage,
} from '../../../../hooks/Useadminbooking';

import { AdminBooking } from '@/types/admin.types';
import { BookingStatus } from '@/types';
import type { BookingMessage } from '@/types/booking.types';
import { cn } from '@/utils/utils';
import { Label } from '@radix-ui/react-label';
import { formatDate } from '@/utils/date-utils';
import { serviceDisplayLabel, rideModeLabel } from '@/lib/booking/service-types';
import type { ServiceType } from '@/lib/booking/service-types';
const STATUS_CONFIG: Record<
  BookingStatus,
  { label: string; color: string; icon: any }
> = {
  PENDING: {
    label: 'Pending',
    color: 'bg-amber-50 text-amber-600 border-amber-200',
    icon: Clock3,
  },
  CONFIRMED: {
    label: 'Confirmed',
    color: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    icon: CheckCircle2,
  },
  REJECTED: {
    label: 'Rejected',
    color: 'bg-red-50 text-red-600 border-red-200',
    icon: XCircle,
  },
  CANCELLED: {
    label: 'Cancelled',
    color: 'bg-gray-50 text-gray-600 border-gray-200',
    icon: XCircle,
  },
  COMPLETED: {
    label: 'Completed',
    color: 'bg-blue-50 text-blue-600 border-blue-200',
    icon: CheckCircle2,
  },
};

export default function BookingDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [booking, setBooking] = useState<AdminBooking | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isSending, setIsSending] = useState(false);

  // Status update state
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<BookingStatus>();
  const [statusReason, setStatusReason] = useState('');

  // Reply state (legacy dialog — kept for status change notes)
  const [replyDialogOpen, setReplyDialogOpen] = useState(false);
  const [replyMessage, setReplyMessage] = useState('');
  const [sendEmail, setSendEmail] = useState(true);
  const bookingId = params.id as string;
  // Inline chat state
  const { data: messages = [], isLoading: messagesLoading } =
    useBookingMessages(bookingId);
  const sendAdminMessage = useSendAdminMessage(bookingId);
  const [chatMessage, setChatMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendChatMessage = () => {
    if (!chatMessage.trim()) return;
    sendAdminMessage.mutate(
      { content: chatMessage.trim() },
      { onSuccess: () => setChatMessage('') },
    );
  };

  useEffect(() => {
    fetchBooking();
  }, [bookingId]);

  const fetchBooking = async () => {
    setIsLoading(true);
    try {
      const data = await bookingApi.getBookingById(bookingId);
      setBooking(data);
      setSelectedStatus(data.status);
    } catch (error) {
      toast.error('Failed to load booking', 'Please try again later');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!selectedStatus || selectedStatus === booking?.status) {
      setStatusDialogOpen(false);
      return;
    }

    setIsUpdating(true);
    try {
      await bookingApi.updateBookingStatus(bookingId, selectedStatus, statusReason);

      toast.success(
        'Status Updated',
        `Booking is now ${STATUS_CONFIG[selectedStatus].label}`,
      );

      // Refresh booking data
      fetchBooking();
      setStatusDialogOpen(false);
      setStatusReason('');
    } catch (error) {
      toast.error('Update failed', 'Could not update booking status');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleSendReply = async () => {
    if (!replyMessage.trim()) {
      toast.error('Message required', 'Please enter a message to send');
      return;
    }

    setIsSending(true);
    try {
      await bookingApi.adminRespond(bookingId, replyMessage, sendEmail);

      toast.success('Reply Sent', 'Your response has been sent to the customer');

      setReplyDialogOpen(false);
      setReplyMessage('');

      // Refresh booking to show updated notes
      fetchBooking();
    } catch (error) {
      toast.error('Failed to send', 'Could not send your reply');
    } finally {
      setIsSending(false);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10 rounded-lg" />
          <Skeleton className="h-8 w-64" />
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48 mb-2" />
            <Skeleton className="h-4 w-64" />
          </CardHeader>
          <CardContent className="space-y-6">
            <Skeleton className="h-32 w-full rounded-lg" />
            <Skeleton className="h-40 w-full rounded-lg" />
            <Skeleton className="h-24 w-full rounded-lg" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-foreground mb-2">Booking Not Found</h2>
        <p className="text-muted-foreground mb-6">
          The booking you&apos;re looking for doesn&apos;t exist.
        </p>
        <Button onClick={() => router.push('/admin/bookings')}>Back to Bookings</Button>
      </div>
    );
  }

  const StatusIcon = STATUS_CONFIG[booking.status].icon;
  const customerName =
    booking.guestName ||
    (booking.user
      ? `${booking.user.firstName || ''} ${booking.user.lastName || ''}`.trim()
      : 'Guest') ||
    'Anonymous';
  const customerEmail =
    booking.guestEmail || booking.user?.email || 'No email provided';
  const customerPhone = booking.guestPhone || 'Not provided';
  const customerInitials = getInitials(customerName);
  const serviceType: ServiceType = booking.serviceType ?? 'SHUTTLE_BUS';
  const isDoor2Gate = serviceType === 'DOOR2GATE';
  const rideMode = booking.rideMode ?? undefined;
  const isPrivateCar = isDoor2Gate && rideMode === 'PRIVATE';

  return (
    <div className="space-y-6">
      {/* Header with back button */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            className="h-8 w-8"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-3 flex-wrap">
              Booking Details
              <Badge
                variant="outline"
                className={cn('text-xs font-mono', STATUS_CONFIG[booking.status].color)}
              >
                <StatusIcon className="w-3 h-3 mr-1" />
                {STATUS_CONFIG[booking.status].label}
              </Badge>
              {isDoor2Gate && (
                <Badge
                  variant="outline"
                  className="text-xs bg-[#7ac142]/10 text-[#4a8f2a] border-[#7ac142]/30"
                >
                  <Car className="w-3 h-3 mr-1" />
                  {serviceDisplayLabel(serviceType)}
                  {rideMode ? ` · ${rideModeLabel(rideMode)}` : ''}
                </Badge>
              )}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Reference:{' '}
              <span className="font-mono text-primary">{booking.bookingReference}</span>
            </p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={() => setStatusDialogOpen(true)}>
            Update Status
          </Button>
        </div>
      </div>

      {/* Main content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column - Trip & Customer Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Trip Details Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {isDoor2Gate ? (
                  <Car className="h-5 w-5 text-primary" />
                ) : (
                  <Bus className="h-5 w-5 text-primary" />
                )}
                Trip Details
              </CardTitle>
              {isDoor2Gate && (
                <CardDescription>
                  {serviceDisplayLabel(serviceType)}
                  {rideMode ? ` — ${rideModeLabel(rideMode)}` : ''}
                </CardDescription>
              )}
            </CardHeader>
            <CardContent className="space-y-6">
              {isDoor2Gate && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-[#7ac142]/10 border border-[#7ac142]/20">
                  <Car className="w-4 h-4 text-[#4a8f2a] shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {serviceDisplayLabel(serviceType)}
                    </p>
                    {rideMode && (
                      <p className="text-xs text-muted-foreground">
                        {rideModeLabel(rideMode)} door-to-door transfer
                      </p>
                    )}
                  </div>
                </div>
              )}
              {/* Route */}
              <div className="bg-muted/30 rounded-xl p-5">
                <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="flex-1 text-center md:text-left">
                    <div className="text-sm text-muted-foreground mb-1">From</div>
                    <div className="font-semibold text-lg">{booking.fromLocation}</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {booking.fromCode || ''}{' '}
                      {booking.fromCity ? `• ${booking.fromCity}` : ''}
                    </div>
                    {booking.fromLatitude != null && booking.fromLongitude != null && (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${booking.fromLatitude},${booking.fromLongitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        Open pickup pin
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-muted-foreground">
                    <ChevronRight className="w-4 h-4" />
                  </div>

                  <div className="flex-1 text-center md:text-right">
                    <div className="text-sm text-muted-foreground mb-1">To</div>
                    <div className="font-semibold text-lg">{booking.toLocation}</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {booking.toCode || ''}{' '}
                      {booking.toCity ? `• ${booking.toCity}` : ''}
                    </div>
                    {booking.toLatitude != null && booking.toLongitude != null && (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${booking.toLatitude},${booking.toLongitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        Open drop-off pin
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Date & Time */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <div className="text-xs text-muted-foreground mb-1">
                    Departure Date
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-primary" />
                    <span className="font-medium">
                      {format(new Date(booking.departureDate), 'MMM d, yyyy')}
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground mb-1">
                    Departure Time
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-primary" />
                    <span className="font-medium">{booking.departureTime}</span>
                  </div>
                </div>
                {booking.tripType === 'ROUND_TRIP' && booking.returnDate && (
                  <>
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">
                        Return Date
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-primary" />
                        <span className="font-medium">
                          {format(new Date(booking.returnDate), 'MMM d, yyyy')}
                        </span>
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">
                        Return Time
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-primary" />
                        <span className="font-medium">{booking.returnTime}</span>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Passengers */}
              <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-primary" />
                  <span className="text-sm">Number of Passengers</span>
                </div>
                <Badge variant="outline" className="text-sm">
                  {booking.passengers}{' '}
                  {booking.passengers > 1 ? 'passengers' : 'passenger'}
                </Badge>
              </div>

              {/* Passenger details from API */}
              {(booking.passengerSummary ||
                (booking.passengerDetails && booking.passengerDetails.length > 0)) && (
                <div className="mt-4 p-4 rounded-lg border border-border bg-muted/20 space-y-2">
                  <div className="text-sm font-medium text-foreground">
                    Passenger breakdown
                  </div>
                  {booking.passengerSummary && (
                    <div className="flex flex-wrap gap-2 text-xs">
                      {booking.passengerSummary.adultCount > 0 && (
                        <Badge variant="secondary">
                          Adults: {booking.passengerSummary.adultCount}
                        </Badge>
                      )}
                      {booking.passengerSummary.childCount > 0 && (
                        <Badge variant="secondary">
                          Children: {booking.passengerSummary.childCount}
                        </Badge>
                      )}
                      {booking.passengerSummary.infantCount > 0 && (
                        <Badge variant="secondary">
                          Infants: {booking.passengerSummary.infantCount}
                        </Badge>
                      )}
                      {booking.passengerSummary.seniorCount > 0 && (
                        <Badge variant="secondary">
                          Seniors: {booking.passengerSummary.seniorCount}
                        </Badge>
                      )}
                      {booking.passengerSummary.requiresAssistanceCount > 0 && (
                        <Badge
                          variant="outline"
                          className="text-amber-600 border-amber-300"
                        >
                          Wheelchair/assistance:{' '}
                          {booking.passengerSummary.requiresAssistanceCount}
                        </Badge>
                      )}
                    </div>
                  )}
                  {booking.passengerDetails && booking.passengerDetails.length > 0 && (
                    <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                      {booking.passengerDetails.map(
                        (
                          p: {
                            type?: string;
                            age?: number;
                            requiresAssistance?: boolean;
                            assistanceType?: string;
                            specialNeeds?: string;
                          },
                          i: number,
                        ) => (
                          <li key={i} className="flex items-center gap-2">
                            <span className="capitalize">{p.type}</span>
                            {p.age != null && <span>(age {p.age})</span>}
                            {p.requiresAssistance && (
                              <Badge variant="outline" className="text-[10px]">
                                {p.assistanceType || 'Assistance'}
                              </Badge>
                            )}
                            {p.specialNeeds && <span>— {p.specialNeeds}</span>}
                          </li>
                        ),
                      )}
                    </ul>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Customer Information Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5 text-primary" />
                Customer Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-start gap-4">
                <Avatar className="h-16 w-16 border-2 border-primary/20">
                  <AvatarFallback className="bg-primary/10 text-primary text-lg">
                    {customerInitials}
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1 space-y-3">
                  <div>
                    <h3 className="text-lg font-semibold">{customerName}</h3>
                    <Badge variant="outline" className="mt-1 text-xs">
                      {booking.userType === 'REGISTERED' ? 'Registered User' : 'Guest'}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="flex items-center gap-2 text-sm">
                      <Mail className="w-4 h-4 text-muted-foreground" />
                      <span className="text-muted-foreground">{customerEmail}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="w-4 h-4 text-muted-foreground" />
                      <span className="text-muted-foreground">{customerPhone}</span>
                    </div>
                  </div>

                  {booking.user && (
                    <div className="text-xs text-muted-foreground mt-2 pt-2 border-t border-border">
                      Account created: {formatDate(booking.user.createdAt, 'PPP')}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Messages — inline chat with customer */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <MessageSquare className="h-4 w-4 text-primary" />
                Messages
                {messages.filter(
                  (m: BookingMessage) => !m.isRead && m.senderType !== 'ADMIN',
                ).length > 0 && (
                  <span className="ml-1 bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                    {
                      messages.filter(
                        (m: BookingMessage) => !m.isRead && m.senderType !== 'ADMIN',
                      ).length
                    }{' '}
                    new
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {/* Thread */}
              <div className="max-h-80 overflow-y-auto px-4 py-3 space-y-3 bg-muted/10 border-y border-border">
                {messagesLoading ? (
                  <div className="flex items-center justify-center py-8 gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading messages…
                  </div>
                ) : messages.length === 0 ? (
                  <p className="text-center text-sm text-muted-foreground py-8">
                    No messages yet. Send one to start the conversation.
                  </p>
                ) : (
                  messages.map((msg: BookingMessage) => {
                    const isAdmin = msg.senderType === 'ADMIN';
                    return (
                      <div
                        key={msg.id}
                        className={cn(
                          'flex flex-col gap-1 max-w-[80%]',
                          isAdmin ? 'items-end ml-auto' : 'items-start',
                        )}
                      >
                        <div
                          className={cn(
                            'rounded-2xl px-3.5 py-2 text-sm leading-relaxed',
                            isAdmin
                              ? 'bg-primary text-primary-foreground rounded-tr-sm'
                              : 'bg-background border border-border text-foreground rounded-tl-sm',
                          )}
                        >
                          {msg.content}
                        </div>
                        <span className="text-[10px] text-muted-foreground px-1">
                          {isAdmin
                            ? msg.senderName || 'You'
                            : msg.senderName || customerName}{' '}
                          · {format(new Date(msg.createdAt), 'MMM d, HH:mm')}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Compose */}
              <div className="flex gap-2 items-end p-3">
                <Textarea
                  placeholder={`Message to ${customerName}…`}
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendChatMessage();
                    }
                  }}
                  rows={2}
                  className="resize-none text-sm flex-1"
                />
                <Button
                  size="icon"
                  onClick={handleSendChatMessage}
                  disabled={!chatMessage.trim() || sendAdminMessage.isPending}
                  className="h-10 w-10 shrink-0"
                >
                  {sendAdminMessage.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right column - Summary & Actions */}
        <div className="space-y-6">
          {/* Price Summary Card */}
          <Card>
            <CardHeader>
              <CardTitle>Booking Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Service</span>
                <span className="font-medium text-right">
                  {serviceDisplayLabel(serviceType)}
                  {rideMode ? ` · ${rideModeLabel(rideMode)}` : ''}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">
                  {isPrivateCar ? 'Vehicle fare' : 'Total fare'}
                </span>
                <span className="font-medium">
                  {booking.price.toLocaleString()} {booking.currency ?? 'Euro'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Passengers</span>
                <span className="font-medium">{booking.passengers}</span>
              </div>
              <Separator />
              <div className="flex justify-between items-center text-lg">
                <span className="font-semibold">Total</span>
                <span className="font-bold text-primary">
                  {booking.price.toLocaleString()} {booking.currency ?? 'Euro'}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Timeline Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Timeline</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Created</span>
                <span className="font-medium">
                  {format(new Date(booking.createdAt), 'MMM d, yyyy • HH:mm')}
                </span>
              </div>
              {booking.confirmedAt && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Confirmed</span>
                  <span className="font-medium">
                    {format(new Date(booking.confirmedAt), 'MMM d, yyyy • HH:mm')}
                  </span>
                </div>
              )}
              {booking.cancelledAt && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Cancelled</span>
                  <span className="font-medium">
                    {format(new Date(booking.cancelledAt), 'MMM d, yyyy • HH:mm')}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => window.print()}
              >
                <Printer className="w-4 h-4 mr-2" />
                Print Details
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => {
                  // Download as JSON
                  const dataStr = JSON.stringify(booking, null, 2);
                  const dataUri =
                    'data:application/json;charset=utf-8,' +
                    encodeURIComponent(dataStr);
                  const exportFileDefaultName = `booking-${booking.bookingReference}.json`;
                  const linkElement = document.createElement('a');
                  linkElement.setAttribute('href', dataUri);
                  linkElement.setAttribute('download', exportFileDefaultName);
                  linkElement.click();
                }}
              >
                <Download className="w-4 h-4 mr-2" />
                Export Data
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Status Update Dialog */}
      <Dialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Booking Status</DialogTitle>
            <DialogDescription>
              Change the status of this booking. The customer will be notified.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>New Status</Label>
              <Select
                value={selectedStatus}
                onValueChange={(value) => setSelectedStatus(value as BookingStatus)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                    <SelectItem key={key} value={key}>
                      <div className="flex items-center gap-2">
                        <config.icon className="w-4 h-4" />
                        {config.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reason">
                Reason <span className="text-destructive">*</span>{' '}
                <span className="text-xs text-muted-foreground font-normal">
                  (shown to customer)
                </span>
              </Label>
              <Textarea
                id="reason"
                placeholder="Add a note about this status change..."
                value={statusReason}
                onChange={(e) => setStatusReason(e.target.value)}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setStatusDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleStatusUpdate}
              disabled={
                !selectedStatus || selectedStatus === booking.status || isUpdating
              }
            >
              {isUpdating ? 'Updating...' : 'Update Status'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reply Dialog */}
      <Dialog open={replyDialogOpen} onOpenChange={setReplyDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reply to Customer</DialogTitle>
            <DialogDescription>
              Send a message to {customerName} about their booking.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="message">Your Message</Label>
              <Textarea
                id="message"
                placeholder="Type your response here..."
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                rows={5}
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="sendEmail"
                checked={sendEmail}
                onChange={(e) => setSendEmail(e.target.checked)}
                className="w-4 h-4 rounded border-border text-primary focus:ring-primary"
              />
              <Label htmlFor="sendEmail" className="text-sm">
                Send email notification to customer
              </Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setReplyDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSendReply}
              disabled={!replyMessage.trim() || isSending}
            >
              {isSending ? 'Sending...' : 'Send Reply'}
              <Send className="w-4 h-4 ml-2" />
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
