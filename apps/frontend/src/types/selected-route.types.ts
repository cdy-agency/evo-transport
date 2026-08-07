import type { SearchResult } from "@/types/search.types";
import type { BookingDraftStored } from "@/lib/booking/booking-draft";

export interface SelectedRouteStored extends BookingDraftStored {
  fromLocation: string;
  toLocation: string;
  fromCode?: string;
  fromCity: string;
  toCity: string;
  toCode?: string;
  distance?: number;
  shuttle: SearchResult;
}
