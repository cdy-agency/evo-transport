'use client';

import { useEffect, useRef, useCallback } from 'react';
import mapboxgl from 'mapbox-gl';
import { Loader2 } from 'lucide-react';
import type { MapLocation } from '@/hooks/useMapBooking';
import {
  MAP_DEFAULT_CENTER,
  MAP_DEFAULT_ZOOM,
} from '@/components/booking/mapBookingConstants';

interface MapViewProps {
  from: MapLocation | null;
  to: MapLocation | null;
  isGeocoding: boolean;
  onMapClick: (lat: number, lng: number) => void;
  /** Smaller hero embed — fewer controls, tighter camera padding. */
  compact?: boolean;
}

function hasValidCoords(loc: MapLocation | null): loc is MapLocation {
  return (
    !!loc &&
    Number.isFinite(loc.latitude) &&
    Number.isFinite(loc.longitude)
  );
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

function findLabelAnchorLayer(map: mapboxgl.Map): string | undefined {
  const layers = map.getStyle()?.layers ?? [];
  for (const layer of layers) {
    if (layer.type === 'symbol') return layer.id;
  }
  return undefined;
}

function ensureRouteLayers(map: mapboxgl.Map, compact: boolean) {
  if (!map.isStyleLoaded()) return false;

  try {
    if (!map.getSource('route')) {
      map.addSource('route', { type: 'geojson', data: EMPTY_ROUTE });
    }

    const beforeId = findLabelAnchorLayer(map);
    const glowWidth = compact ? 12 : 8;
    const lineWidth = compact ? 4 : 2.5;

    if (!map.getLayer('route-glow')) {
      map.addLayer(
        {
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
        },
        beforeId,
      );
    }

    if (!map.getLayer('route-line')) {
      map.addLayer(
        {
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
        },
        beforeId,
      );
    }

    return true;
  } catch (err) {
    console.error('Failed to add route layers:', err);
    return false;
  }
}

function focusCamera(
  map: mapboxgl.Map,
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
      zoom: compact ? 11 : 10,
      duration: 800,
    });
    return;
  }

  const bounds = new mapboxgl.LngLatBounds()
    .extend([from.longitude, from.latitude])
    .extend([to.longitude, to.latitude]);
  map.fitBounds(bounds, {
    padding: compact ? 28 : 80,
    maxZoom: compact ? 10 : 10,
    duration: 800,
  });
}

function createPinElement(
  label: string,
  variant: "departure" | "destination",
): HTMLElement {
  const fill =
    variant === "departure" ? "var(--button)" : "var(--primary)";
  const chipFg =
    variant === "departure" ? "#0f172a" : "var(--primary-foreground)";
  const wrap = document.createElement("div");
  wrap.style.cssText =
    "display:flex;flex-direction:column;align-items:center;cursor:pointer;";

  const chip = document.createElement("div");
  chip.textContent = label;
  chip.style.cssText = `background:${fill};color:${chipFg};font-size:11px;font-weight:700;
    padding:3px 10px;border-radius:999px;margin-bottom:2px;white-space:nowrap;
    max-width:180px;overflow:hidden;text-overflow:ellipsis;box-shadow:0 2px 8px rgba(0,0,0,0.25);`;

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "30");
  svg.setAttribute("height", "30");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.style.filter = "drop-shadow(0 2px 4px rgba(0,0,0,0.3))";
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("fill", fill);
  path.setAttribute('d', 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z');
  svg.appendChild(path);
  wrap.appendChild(chip);
  wrap.appendChild(svg);
  return wrap;
}

export function MapView({ from, to, isGeocoding, onMapClick, compact = false }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const fromMarker = useRef<mapboxgl.Marker | null>(null);
  const toMarker = useRef<mapboxgl.Marker | null>(null);
  const fromRef = useRef(from);
  const toRef = useRef(to);
  const compactRef = useRef(compact);
  const routeRequestIdRef = useRef(0);
  /** Avoid flying to default Europe view on first mount (map is already initialized there). */
  const hadAnyPinRef = useRef(false);

  fromRef.current = from;
  toRef.current = to;
  compactRef.current = compact;

  const syncRouteAndCamera = useCallback((map: mapboxgl.Map) => {
    if (!ensureRouteLayers(map, compactRef.current)) return;

    const source = map.getSource('route') as mapboxgl.GeoJSONSource | undefined;
    if (!source) return;

    const currentFrom = fromRef.current;
    const currentTo = toRef.current;

    if (currentFrom || currentTo) hadAnyPinRef.current = true;

    if (hasValidCoords(currentFrom) && hasValidCoords(currentTo)) {
      const arc = buildArc(currentFrom, currentTo);
      source.setData(arc);
      focusCamera(map, currentFrom, currentTo, compactRef.current);

      const requestId = ++routeRequestIdRef.current;
      const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';
      void fetchDrivingRoute(currentFrom, currentTo, token).then((driving) => {
        if (requestId !== routeRequestIdRef.current) return;
        if (!driving) return;
        const liveSource = map.getSource('route') as mapboxgl.GeoJSONSource | undefined;
        liveSource?.setData(driving);
      });
      return;
    }

    source.setData(EMPTY_ROUTE);

    if (hasValidCoords(currentFrom)) {
      map.flyTo({
        center: [currentFrom.longitude, currentFrom.latitude],
        zoom: compactRef.current ? 9.5 : Math.max(map.getZoom(), 6.2),
        duration: 650,
      });
      return;
    }

    if (hasValidCoords(currentTo)) {
      map.flyTo({
        center: [currentTo.longitude, currentTo.latitude],
        zoom: compactRef.current ? 9.5 : Math.max(map.getZoom(), 6.2),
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

  const scheduleRouteSync = useCallback(
    (map: mapboxgl.Map) => {
      const apply = () => syncRouteAndCamera(map);
      if (map.isStyleLoaded()) {
        apply();
      } else {
        map.once('load', apply);
      }
    },
    [syncRouteAndCamera],
  );

  const syncRouteRef = useRef(syncRouteAndCamera);
  syncRouteRef.current = syncRouteAndCamera;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "";

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/light-v11',
      center: MAP_DEFAULT_CENTER,
      zoom: MAP_DEFAULT_ZOOM,
      minZoom: 2,
      maxZoom: 14,
      attributionControl: false,
    });

    map.addControl(
      new mapboxgl.NavigationControl({ showCompass: false }),
      compact ? "top-right" : "bottom-right",
    );
    if (!compact) {
      map.addControl(
        new mapboxgl.ScaleControl({ maxWidth: 100, unit: "metric" }),
        "bottom-left",
      );
    }

    map.on('load', () => {
      containerRef.current
        ?.querySelector('.mapboxgl-ctrl-attrib')
        ?.remove();
      containerRef.current
        ?.querySelector('.mapboxgl-ctrl-logo')
        ?.remove();

      syncRouteRef.current(map);
      map.resize();
    });

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [compact]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const handler = (e: mapboxgl.MapMouseEvent) => {
      if (isGeocoding) return;
      onMapClick(e.lngLat.lat, e.lngLat.lng);
    };
    map.on("click", handler);
    map.getCanvas().style.cursor = isGeocoding ? "wait" : "crosshair";
    return () => {
      map.off("click", handler);
    };
  }, [isGeocoding, onMapClick]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    fromMarker.current?.remove();
    if (hasValidCoords(from)) {
      fromMarker.current = new mapboxgl.Marker({
        element: createPinElement(from.city || from.name, "departure"),
        anchor: "bottom",
      }).setLngLat([from.longitude, from.latitude]).addTo(map);
    }
  }, [from]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    toMarker.current?.remove();
    if (hasValidCoords(to)) {
      toMarker.current = new mapboxgl.Marker({
        element: createPinElement(to.city || to.name, "destination"),
        anchor: "bottom",
      }).setLngLat([to.longitude, to.latitude]).addTo(map);
    }
  }, [to]);

  /** Route curve + camera: both pins → fit bounds; one pin → fly to stop; none → default Europe view. */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    scheduleRouteSync(map);
  }, [from, to, compact, scheduleRouteSync]);

  /** Keep canvas in sync when the hero map panel is resized (compact embed). */
  useEffect(() => {
    const map = mapRef.current;
    const el = containerRef.current;
    if (!map || !el) return;

    const ro = new ResizeObserver(() => {
      map.resize();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="absolute inset-0">
      <div
        ref={containerRef}
        className="absolute inset-0 [&_.mapboxgl-map]:absolute [&_.mapboxgl-map]:inset-0 [&_.mapboxgl-canvas]:outline-none"
      />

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
