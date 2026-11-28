'use client';

import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import type { MapLocation } from '@/hooks/useMapBooking';
import { getDefaultBelgiumShuttleSuggestions } from '@/data/belgiumShuttleLocations';
import {
  geocodeFreeformAddress,
  groupSearchResults,
  searchBookingLocations,
} from '@/lib/bookingLocationSearch';

const DEFAULT_SUGGESTIONS = getDefaultBelgiumShuttleSuggestions();

function parseGoogleMapsCoordinates(
  input: string,
): { lat: number; lng: number } | null {
  const text = input.trim();
  if (!text) return null;

  const atMatch = text.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (atMatch) {
    return { lat: Number(atMatch[1]), lng: Number(atMatch[2]) };
  }

  const pairMatch = text.match(/[?&](?:q|ll)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (pairMatch) {
    return { lat: Number(pairMatch[1]), lng: Number(pairMatch[2]) };
  }

  return null;
}

export function useLocationSearchField(onSelect: (loc: MapLocation | null) => void) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<MapLocation[]>(DEFAULT_SUGGESTIONS);
  const [searching, setSearching] = useState(false);
  const [showManualPanel, setShowManualPanel] = useState(false);
  const [manualAddress, setManualAddress] = useState('');
  const [manualLoading, setManualLoading] = useState(false);
  const [manualResults, setManualResults] = useState<MapLocation[]>([]);
  const [manualError, setManualError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const grouped = useMemo(() => groupSearchResults(results), [results]);
  const groupedManual = useMemo(
    () => groupSearchResults(manualResults),
    [manualResults],
  );

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!query.trim()) {
      setResults(DEFAULT_SUGGESTIONS);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';
        const locs = await searchBookingLocations(query, token);
        setResults(locs);
      } finally {
        setSearching(false);
      }
    }, 350);
  }, [query]);

  useEffect(() => {
    if (results.length > 0) setShowManualPanel(false);
  }, [results.length]);

  const resetPanel = useCallback(() => {
    setShowManualPanel(false);
    setManualAddress('');
    setManualResults([]);
    setManualError(null);
    setManualLoading(false);
    setQuery('');
    setResults(DEFAULT_SUGGESTIONS);
  }, []);

  const handleSelect = useCallback(
    (loc: MapLocation) => {
      onSelect(loc);
      resetPanel();
    },
    [onSelect, resetPanel],
  );

  const openManualPanel = useCallback(() => {
    setShowManualPanel(true);
    setManualAddress(query.trim());
    setManualResults([]);
    setManualError(null);
  }, [query]);

  const closeManualPanel = useCallback(() => {
    setShowManualPanel(false);
    setManualResults([]);
    setManualError(null);
  }, []);

  const runManualLookup = useCallback(async () => {
    const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';
    const text = manualAddress.trim();
    if (!text) {
      setManualError('Enter a full street address, city, and country.');
      return;
    }
    if (!token) {
      setManualError(
        'Address lookup needs a Mapbox token. You can still set this stop by clicking the map.',
      );
      return;
    }
    setManualLoading(true);
    setManualError(null);
    setManualResults([]);
    try {
      const locs = await geocodeFreeformAddress(text, token);
      if (locs.length === 0) {
        setManualError(
          'No match found. Add postal code and country, or set the pin on the map.',
        );
        return;
      }
      if (locs.length === 1) {
        handleSelect(locs[0]);
        return;
      }
      setManualResults(locs);
    } catch {
      setManualError('Lookup failed. Try again or use the map.');
    } finally {
      setManualLoading(false);
    }
  }, [manualAddress, handleSelect]);

  const useManualAsEntered = useCallback(() => {
    const text = manualAddress.trim();
    if (!text) {
      setManualError('Enter an address or a Google Maps link first.');
      return;
    }

    const coords = parseGoogleMapsCoordinates(text);
    handleSelect({
      name: text,
      listTitle: text.length > 70 ? `${text.slice(0, 67)}...` : text,
      listSubtitle: coords
        ? 'Manual location (Google Maps coordinates detected)'
        : 'Manual location (exact text as entered by customer)',
      city: 'Manual entry',
      country: 'Unspecified',
      latitude: coords?.lat ?? Number.NaN,
      longitude: coords?.lng ?? Number.NaN,
      kind: 'manual',
      countryCode: 'ZZ',
    });
  }, [manualAddress, handleSelect]);

  return {
    query,
    setQuery,
    results,
    searching,
    grouped,
    showManualPanel,
    manualAddress,
    setManualAddress,
    manualLoading,
    manualResults,
    manualError,
    groupedManual,
    handleSelect,
    resetPanel,
    openManualPanel,
    closeManualPanel,
    runManualLookup,
    useManualAsEntered,
    ensureSuggestions: () => {
      if (!query.trim()) setResults(DEFAULT_SUGGESTIONS);
    },
  };
}

export type LocationSearchFieldState = ReturnType<typeof useLocationSearchField>;
