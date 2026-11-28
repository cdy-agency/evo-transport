'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { Loader2, LocateFixed, Map as MapIcon, Satellite } from 'lucide-react';
import type { MapLocation } from '@/hooks/useMapBooking';
import type mapboxgl from 'mapbox-gl';
import {
  MAP_DEFAULT_CENTER,
  MAP_DEFAULT_ZOOM,
} from '@/components/booking/mapBookingConstants';

type MapboxMap = mapboxgl.Map;
type MapboxMarker = mapboxgl.Marker;
type MapboxGeoJSONSource = mapboxgl.GeoJSONSource;
type MapboxMapMouseEvent = mapboxgl.MapMouseEvent;
type MapboxApi = typeof mapboxgl;

interface MapViewProps {
  from: MapLocation | null;
  to: MapLocation | null;
  isGeocoding: boolean;
  onMapClick: (lat: number, lng: number) => void;
  onPinMove: (pin: 'from' | 'to', lat: number, lng: number) => void;
  /** Smaller hero embed — fewer controls, tighter camera padding. */
  compact?: boolean;
}

function hasValidCoords(loc: MapLocation | null): loc is MapLocation {
  return !!loc && Number.isFinite(loc.latitude) && Number.isFinite(loc.longitude);
}

const EMPTY_ROUTE: GeoJSON.Feature<GeoJSON.LineString> = {
  type: 'Feature',
  geometry: { type: 'LineString', coordinates: [] },
  properties: {},
};

/** Minimum span (~2 km) so same/nearby stops still draw a visible segment. */
const MIN_ROUTE_SPAN_DEG = 0.018;

async function fetchDrivingRoute(
  from: MapLocation,
  to: MapLocation,
  token: string,
): Promise<GeoJSON.Feature<GeoJSON.LineString> | null> {
  if (!token) return null;

  const coords = `${from.longitude},${from.latitude};${to.longitude},${to.latitude}`;
  const url =
    `https://api.mapbox.com/directions/v5/mapbox/driving/${coords}` +
    `?geometries=geojson&overview=full&access_token=${token}`;

  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      routes?: { geometry?: GeoJSON.LineString }[];
    };
    const geometry = data.routes?.[0]?.geometry;
    if (!geometry || geometry.type !== 'LineString') return null;
    return { type: 'Feature', geometry, properties: {} };
  } catch {
    return null;
  }
}

function buildArc(a: MapLocation, b: MapLocation): GeoJSON.Feature<GeoJSON.LineString> {
  let dy = b.latitude - a.latitude;
  let dx = b.longitude - a.longitude;
  const dist = Math.hypot(dx, dy);

  if (dist < MIN_ROUTE_SPAN_DEG) {
    const scale = MIN_ROUTE_SPAN_DEG / Math.max(dist, 1e-12);
    dx *= scale;
    dy *= scale;
  }

  const offset = Math.max(dist, MIN_ROUTE_SPAN_DEG) * 0.25;
  const span = Math.hypot(dx, dy) || MIN_ROUTE_SPAN_DEG;
  const midLat = (a.latitude + b.latitude) / 2 - (dx * offset) / span;
  const midLng = (a.longitude + b.longitude) / 2 + (dy * offset) / span;
  const steps = 80;
  const coords: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const t1 = 1 - t;
    coords.push([
      t1 * t1 * a.longitude + 2 * t1 * t * midLng + t * t * b.longitude,
      t1 * t1 * a.latitude + 2 * t1 * t * midLat + t * t * b.latitude,
    ]);
  }
  return {
    type: 'Feature',
    geometry: { type: 'LineString', coordinates: coords },
    properties: {},
  };
}

function waitForContainerSize(el: HTMLElement): Promise<void> {
  if (el.clientWidth > 0 && el.clientHeight > 0) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const observer = new ResizeObserver(() => {
      if (el.clientWidth > 0 && el.clientHeight > 0) {
        observer.disconnect();
        resolve();
      }
    });
    observer.observe(el);
  });
}

function ensureRouteLayers(map: MapboxMap, compact: boolean) {
  if (!map.isStyleLoaded()) return false;

  try {
    if (!map.getSource('route')) {
      map.addSource('route', { type: 'geojson', data: EMPTY_ROUTE });
    }

    const glowWidth = compact ? 12 : 8;
    const lineWidth = compact ? 4 : 2.5;

    if (!map.getLayer('route-glow')) {
      map.addLayer({
        id: 'route-glow',
        type: 'line',
        source: 'route',
        layout: {
          'line-cap': 'round',
          'line-join': 'round',
        },
        paint: {
          'line-color': compact ? '#7fe284' : '#3b82f6',
          'line-width': glowWidth,
          'line-opacity': 0.25,
        },
      });
    }

    if (!map.getLayer('route-line')) {
      map.addLayer({
        id: 'route-line',
        type: 'line',
        source: 'route',
        layout: {
          'line-cap': 'round',
          'line-join': 'round',
        },
        paint: {
          'line-color': compact ? '#15803d' : '#1d4ed8',
          'line-width': lineWidth,
          'line-opacity': 0.95,
        },
      });
    }

    return true;
  } catch (err) {
    console.error('Failed to add route layers:', err);
    return false;
  }
}

function focusCamera(
  map: MapboxMap,
  from: MapLocation,
  to: MapLocation,
  compact: boolean,
) {
  const sameStop =
    Math.abs(from.latitude - to.latitude) < 1e-6 &&
    Math.abs(from.longitude - to.longitude) < 1e-6;

  if (sameStop) {
    map.flyTo({
      center: [from.longitude, from.latitude],
      zoom: compact ? 11 : 17,
      duration: 800,
    });
    return;
  }

  const bounds: [[number, number], [number, number]] = [
    [from.longitude, from.latitude],
    [to.longitude, to.latitude],
  ];
  map.fitBounds(bounds, {
    padding: compact ? 28 : 80,
    maxZoom: compact ? 10 : 15,
    duration: 800,
  });
}

function createPinElement(
  label: string,
  variant: 'departure' | 'destination',
): HTMLElement {
  const fill = variant === 'departure' ? 'var(--button)' : 'var(--primary)';
  const chipFg = variant === 'departure' ? '#0f172a' : 'var(--primary-foreground)';
  const wrap = document.createElement('div');
  wrap.style.cssText =
    'display:flex;flex-direction:column;align-items:center;cursor:pointer;';

  const chip = document.createElement('div');
  chip.textContent = label;
  chip.style.cssText = `background:${fill};color:${chipFg};font-size:11px;font-weight:700;
    padding:3px 10px;border-radius:999px;margin-bottom:2px;white-space:nowrap;
    max-width:180px;overflow:hidden;text-overflow:ellipsis;box-shadow:0 2px 8px rgba(0,0,0,0.25);`;

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '30');
  svg.setAttribute('height', '30');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.style.filter = 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))';
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('fill', fill);
  path.setAttribute(
    'd',
    'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z',
  );
  svg.appendChild(path);
  wrap.appendChild(chip);
  wrap.appendChild(svg);
  return wrap;
}

export function MapView({
  from,
  to,
  isGeocoding,
  onMapClick,
  onPinMove,
  compact = false,
}: MapViewProps) {
  const [baseLayer, setBaseLayer] = useState<'streets' | 'satellite'>('streets');
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapboxMap | null>(null);
  const mapboxRef = useRef<MapboxApi | null>(null);
  const fromMarker = useRef<MapboxMarker | null>(null);
  const toMarker = useRef<MapboxMarker | null>(null);
  const fromRef = useRef(from);
  const toRef = useRef(to);
  const compactRef = useRef(compact);
  const baseLayerRef = useRef(baseLayer);
  const routeRequestIdRef = useRef(0);
  const hadAnyPinRef = useRef(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  fromRef.current = from;
  toRef.current = to;
  compactRef.current = compact;
  baseLayerRef.current = baseLayer;

  const syncRouteAndCamera = useCallback((map: MapboxMap) => {
    if (!ensureRouteLayers(map, compactRef.current)) return;

    const source = map.getSource('route') as MapboxGeoJSONSource | undefined;
    if (!source) return;

    const currentFrom = fromRef.current;
    const currentTo = toRef.current;

    if (currentFrom || currentTo) hadAnyPinRef.current = true;

    if (hasValidCoords(currentFrom) && hasValidCoords(currentTo)) {
      source.setData(buildArc(currentFrom, currentTo));
      focusCamera(map, currentFrom, currentTo, compactRef.current);

      const requestId = ++routeRequestIdRef.current;
      const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';
      void fetchDrivingRoute(currentFrom, currentTo, token).then((driving) => {
        if (requestId !== routeRequestIdRef.current) return;
        if (!driving) return;
        const liveSource = map.getSource('route') as MapboxGeoJSONSource | undefined;
        liveSource?.setData(driving);
      });
      return;
    }

    source.setData(EMPTY_ROUTE);

    if (hasValidCoords(currentFrom)) {
      map.flyTo({
        center: [currentFrom.longitude, currentFrom.latitude],
        zoom: compactRef.current ? 9.5 : 17,
        duration: 650,
      });
      return;
    }

    if (hasValidCoords(currentTo)) {
      map.flyTo({
        center: [currentTo.longitude, currentTo.latitude],
        zoom: compactRef.current ? 9.5 : 17,
        duration: 650,
      });
      return;
    }

    if (hadAnyPinRef.current) {
      map.flyTo({
        center: MAP_DEFAULT_CENTER,
        zoom: MAP_DEFAULT_ZOOM,
        duration: 800,
      });
      hadAnyPinRef.current = false;
    }
  }, []);

  const syncRouteRef = useRef(syncRouteAndCamera);
  syncRouteRef.current = syncRouteAndCamera;

  useEffect(() => {
    let cancelled = false;
    let map: MapboxMap | null = null;
    let resizeObserver: ResizeObserver | null = null;

    async function initMap() {
      const container = containerRef.current;
      if (!container) return;

      const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';
      if (!token) {
        setMapError('Mapbox token is missing. Add NEXT_PUBLIC_MAPBOX_TOKEN to .env');
        return;
      }

      await waitForContainerSize(container);
      if (cancelled) return;

      const mapboxModule = await import('mapbox-gl');

      if (cancelled || !containerRef.current) return;

      const mapbox = mapboxModule.default;
      mapboxRef.current = mapbox;
      mapbox.accessToken = token;

      map = new mapbox.Map({
        container: containerRef.current,
        style:
          baseLayerRef.current === 'streets'
            ? 'mapbox://styles/mapbox/streets-v12'
            : 'mapbox://styles/mapbox/satellite-streets-v12',
        center: MAP_DEFAULT_CENTER,
        zoom: MAP_DEFAULT_ZOOM,
        minZoom: 2,
        maxZoom: 21,
        attributionControl: true,
      });

      map.addControl(
        new mapbox.NavigationControl({ showCompass: false }),
        compactRef.current ? 'top-right' : 'bottom-right',
      );

      map.on('error', (event) => {
        console.error('Mapbox error:', event.error);
        if (!cancelled) {
          setMapError('Map failed to load. Check your Mapbox token.');
        }
      });

      map.on('load', () => {
        if (cancelled || !map) return;

        map.resize();
        syncRouteRef.current(map);
        setMapLoaded(true);
      });

      mapRef.current = map;

      resizeObserver = new ResizeObserver(() => {
        map?.resize();
      });
      resizeObserver.observe(container);
    }

    void initMap();

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      fromMarker.current?.remove();
      toMarker.current?.remove();
      map?.remove();
      mapRef.current = null;
      mapboxRef.current = null;
      setMapLoaded(false);
    };
  }, [compact]);

  const handleBaseLayerChange = (next: 'streets' | 'satellite') => {
    setBaseLayer(next);
    baseLayerRef.current = next;
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    map.once('style.load', () => syncRouteRef.current(map));
    map.setStyle(
      next === 'streets'
        ? 'mapbox://styles/mapbox/streets-v12'
        : 'mapbox://styles/mapbox/satellite-streets-v12',
    );
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setLocationError('Location is not available in this browser.');
      return;
    }

    setIsLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        onMapClick(coords.latitude, coords.longitude);
        mapRef.current?.flyTo({
          center: [coords.longitude, coords.latitude],
          zoom: 18,
          duration: 700,
        });
        setIsLocating(false);
      },
      () => {
        setLocationError(
          'Could not access your location. You can search or pin it on the map.',
        );
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
    );
  };

  useEffect(() => {
    const map = mapRef.current;
    const mapbox = mapboxRef.current;
    if (!map || !mapbox || !mapLoaded) return;

    const handler = (e: MapboxMapMouseEvent) => {
      if (isGeocoding) return;
      onMapClick(e.lngLat.lat, e.lngLat.lng);
    };

    map.on('click', handler);
    map.getCanvas().style.cursor = isGeocoding ? 'wait' : 'crosshair';

    return () => {
      map.off('click', handler);
    };
  }, [isGeocoding, onMapClick, mapLoaded]);

  useEffect(() => {
    const map = mapRef.current;
    const mapbox = mapboxRef.current;
    if (!map || !mapbox || !mapLoaded) return;

    fromMarker.current?.remove();
    if (hasValidCoords(from)) {
      fromMarker.current = new mapbox.Marker({
        element: createPinElement(from.city || from.name, 'departure'),
        anchor: 'bottom',
        draggable: true,
      })
        .setLngLat([from.longitude, from.latitude])
        .addTo(map);
      fromMarker.current.on('dragend', () => {
        const point = fromMarker.current?.getLngLat();
        if (point) onPinMove('from', point.lat, point.lng);
      });
    }
  }, [from, mapLoaded, onPinMove]);

  useEffect(() => {
    const map = mapRef.current;
    const mapbox = mapboxRef.current;
    if (!map || !mapbox || !mapLoaded) return;

    toMarker.current?.remove();
    if (hasValidCoords(to)) {
      toMarker.current = new mapbox.Marker({
        element: createPinElement(to.city || to.name, 'destination'),
        anchor: 'bottom',
        draggable: true,
      })
        .setLngLat([to.longitude, to.latitude])
        .addTo(map);
      toMarker.current.on('dragend', () => {
        const point = toMarker.current?.getLngLat();
        if (point) onPinMove('to', point.lat, point.lng);
      });
    }
  }, [to, mapLoaded, onPinMove]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    if (map.isStyleLoaded()) {
      syncRouteRef.current(map);
    } else {
      map.once('load', () => syncRouteRef.current(map));
    }
  }, [from, to, compact, mapLoaded]);

  return (
    <div className="absolute inset-0">
      <div ref={containerRef} className="h-full w-full min-h-36" />

      <div className="absolute right-3 top-3 z-10 flex flex-wrap items-center justify-end gap-2">
        <div
          className="flex overflow-hidden rounded-lg border border-border bg-background/95 shadow-md"
          aria-label="Map style"
          role="group"
        >
          <button
            type="button"
            aria-pressed={baseLayer === 'streets'}
            disabled={!mapLoaded}
            onClick={() => handleBaseLayerChange('streets')}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            <MapIcon className="h-4 w-4" />
            Map
          </button>
          <button
            type="button"
            aria-pressed={baseLayer === 'satellite'}
            disabled={!mapLoaded}
            onClick={() => handleBaseLayerChange('satellite')}
            className="flex items-center gap-1.5 border-l border-border px-3 py-2 text-xs font-semibold aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            <Satellite className="h-4 w-4" />
            Satellite
          </button>
        </div>
        <button
          type="button"
          onClick={handleLocateMe}
          disabled={isLocating || isGeocoding}
          className="flex h-10 items-center gap-2 rounded-lg border border-border bg-background/95 px-3 text-xs font-semibold shadow-md disabled:opacity-60"
          aria-label="Use my current location once"
        >
          <LocateFixed className="h-4 w-4" />
          {isLocating ? 'Locating…' : 'My location'}
        </button>
      </div>

      {locationError && (
        <p
          role="status"
          className="absolute bottom-3 left-3 z-10 max-w-[min(26rem,calc(100%-1.5rem))] rounded-md bg-background/95 px-3 py-2 text-xs text-destructive shadow-md"
        >
          {locationError}
        </p>
      )}

      {!mapLoaded && !mapError && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted/20 pointer-events-none">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      )}

      {mapError && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted/30 px-4 text-center">
          <p className="text-xs text-muted-foreground">{mapError}</p>
        </div>
      )}

      {isGeocoding && (
        <div
          className="absolute inset-0 flex items-center justify-center
                        bg-background/20 backdrop-blur-[1px] pointer-events-none z-20"
        >
          <div
            className="bg-background border border-border rounded-xl shadow-xl
                          px-4 py-2.5 flex items-center gap-2 text-sm font-medium"
          >
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            Locating…
          </div>
        </div>
      )}
    </div>
  );
}
