import type { SearchResult } from '@/types/search.types';
import type { BookingDraftStored } from '@/lib/booking/booking-draft';
import type { RideMode, ServiceType } from '@/lib/booking/service-types';

export interface SelectedRouteStored extends BookingDraftStored {
  fromLocation: string;
  toLocation: string;
  fromCode?: string;
  fromCity: string;
  toCity: string;
  toCode?: string;
  fromLatitude?: number;
  fromLongitude?: number;
  toLatitude?: number;
  toLongitude?: number;
  distance?: number;
  serviceType?: ServiceType;
  rideMode?: RideMode;
  shuttle: SearchResult;
}
