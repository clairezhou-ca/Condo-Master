import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Award, ShoppingBag, Utensils } from 'lucide-react';
import { MAP_LANDMARKS } from '../data/torontoNeighborhoods';
import type {
  CommuteAnchorId,
  HousingMode,
  ScoredNeighborhood,
} from '../types/housing';
import type {
  DiningTier,
  GroceryTier,
  MapFocusLayer,
  MapPoiItem,
  RouteSummaryInfo,
  TravelModeOption,
} from '../types/mapLayers';
import {
  DINING_TIER_META,
  GROCERY_TIER_META,
  classifyDiningPoi,
  classifyGroceryPoi,
  getCondoEmphasis,
  getPoiEmphasis,
  type RawGooglePlaceInput,
} from '../utils/poiClassifier';
import { getCommuteMinutes } from '../utils/scoring';
import { MapOverlays } from './map/MapOverlays';

interface GoogleTorontoMapProps {
  scoredNeighborhoods: ScoredNeighborhood[];
  selectedId: string | null;
  commuteAnchor: CommuteAnchorId;
  housingMode: HousingMode;
  focusLayer: MapFocusLayer;
  onFocusLayerChange: (layer: MapFocusLayer) => void;
  onCommuteAnchorChange: (anchor: CommuteAnchorId) => void;
  onSelectNeighborhood: (id: string) => void;
  onJumpToInspector?: () => void;
}

const DEFAULT_CENTER = { lat: 43.6431, lng: -79.3965 };
const DEFAULT_TILT = 50;
const DEFAULT_HEADING = -18;

const PLACES_FIELDS = [
  'id',
  'displayName',
  'location',
  'formattedAddress',
  'primaryType',
  'primaryTypeDisplayName',
  'types',
  'priceLevel',
  'rating',
  'userRatingCount',
  'googleMapsURI',
];

function extractLatLng(location: unknown): { lat: number; lng: number } | null {
  if (!location || typeof location !== 'object') return null;
  const loc = location as {
    lat?: number | (() => number);
    lng?: number | (() => number);
  };
  const lat = typeof loc.lat === 'function' ? loc.lat() : loc.lat;
  const lng = typeof loc.lng === 'function' ? loc.lng() : loc.lng;
  if (typeof lat !== 'number' || typeof lng !== 'number' || Number.isNaN(lat) || Number.isNaN(lng)) {
    return null;
  }
  return { lat, lng };
}

function isQuotaError(err: unknown): boolean {
  const msg = String(err ?? '').toUpperCase();
  return (
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT')
  );
}

/**
 * Synchronizes 3D camera tilt, heading, and target focus when switching condos,
 * layers, or spotlighted icons.
 */
const Camera3DController: React.FC<{
  targetLat: number;
  targetLng: number;
  selectedId: string | null;
  focusLayer: MapFocusLayer;
  commuteAnchor: CommuteAnchorId;
  spotlightPoi: MapPoiItem | null;
  is3D: boolean;
  heading: number;
  recenterSignal: number;
}> = ({
  targetLat,
  targetLng,
  selectedId,
  focusLayer,
  commuteAnchor,
  spotlightPoi,
  is3D,
  heading,
  recenterSignal,
}) => {
  const map = useMap();

  // Apply tilt & heading smoothly whenever user toggles 3D/2D or rotates
  useEffect(() => {
    if (!map) return;
    map.moveCamera({
      tilt: is3D ? DEFAULT_TILT : 0,
      heading,
    });
  }, [map, is3D, heading]);

  // Focus camera when selected condo, focus layer, commute anchor, or recenter changes
  useEffect(() => {
    if (!map) return;
    if (focusLayer === 'commute') {
      const anchor = MAP_LANDMARKS.find((l) => l.id === commuteAnchor) ?? MAP_LANDMARKS[2];
      const midLat = (targetLat + anchor.lat) / 2;
      const midLng = (targetLng + anchor.lng) / 2;
      map.moveCamera({
        center: { lat: midLat, lng: midLng },
        zoom: 14.3,
        tilt: is3D ? 45 : 0,
        heading,
      });
      return;
    }

    const zoomForLayer =
      focusLayer === 'dining' || focusLayer === 'grocery' ? 15.6 : 15.0;

    map.moveCamera({
      center: { lat: targetLat, lng: targetLng },
      zoom: zoomForLayer,
      tilt: is3D ? DEFAULT_TILT : 0,
      heading,
    });
  }, [map, selectedId, targetLat, targetLng, focusLayer, commuteAnchor, recenterSignal]);

  // Keep camera steady on POI spotlight so clicked icon stands out clearly against dimmed neighbors
  void spotlightPoi;

  return null;
};

/**
 * Fetches live Google Maps Places API (New) results for Dining (with price levels & Michelin focus)
 * and Groceries (Organic/Luxury, Korean/Asian, Everyday, Artisanal) around the selected condo.
 * Uses session caching & in-flight latching so demo quota is never wasted or retried in loops.
 */
const LivePlacesFetcher: React.FC<{
  selectedId: string | null;
  originLat: number;
  originLng: number;
  focusLayer: MapFocusLayer;
  michelinFocus: boolean;
  onPoisLoaded: (items: MapPoiItem[]) => void;
  onLoadingChange: (loading: boolean) => void;
  onErrorChange: (error: string | null) => void;
}> = ({
  selectedId,
  originLat,
  originLng,
  focusLayer,
  michelinFocus,
  onPoisLoaded,
  onLoadingChange,
  onErrorChange,
}) => {
  const placesLib = useMapsLibrary('places');
  const cacheRef = useRef<Record<string, MapPoiItem[]>>({});
  const inFlightRef = useRef<boolean>(false);
  const lastFetchedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (focusLayer !== 'dining' && focusLayer !== 'grocery') {
      onPoisLoaded([]);
      onLoadingChange(false);
      onErrorChange(null);
      return;
    }

    if (!selectedId || !placesLib) return;

    const queryKey = `${selectedId}:${focusLayer}:${
      focusLayer === 'dining' && michelinFocus ? 'michelin' : 'std'
    }`;

    const cached = cacheRef.current[queryKey];
    if (cached) {
      onPoisLoaded(cached);
      onLoadingChange(false);
      onErrorChange(null);
      return;
    }

    if (inFlightRef.current || lastFetchedKeyRef.current === queryKey) {
      return;
    }

    let cancelled = false;
    inFlightRef.current = true;
    lastFetchedKeyRef.current = queryKey;
    onLoadingChange(true);
    onErrorChange(null);

    const runFetch = async () => {
      try {
        const PlaceClass = (placesLib as unknown as {
          Place?: {
            searchNearby?: (req: Record<string, unknown>) => Promise<{ places?: unknown[] }>;
            searchByText?: (req: Record<string, unknown>) => Promise<{ places?: unknown[] }>;
          };
          SearchNearbyRankPreference?: { POPULARITY?: unknown; DISTANCE?: unknown };
        }).Place;

        const RankPref = (placesLib as unknown as {
          SearchNearbyRankPreference?: { POPULARITY?: unknown; DISTANCE?: unknown };
        }).SearchNearbyRankPreference;

        if (!PlaceClass) {
          throw new Error('Places API library unavailable');
        }

        let rawPlaces: unknown[] = [];

        if (focusLayer === 'dining' && michelinFocus && PlaceClass.searchByText) {
          const res = await PlaceClass.searchByText({
            textQuery: 'Michelin fine dining upscale restaurant Toronto',
            locationBias: {
              center: { lat: originLat, lng: originLng },
              radius: 1500,
            },
            maxResultCount: 16,
            fields: PLACES_FIELDS,
          });
          rawPlaces = res.places ?? [];
        } else if (focusLayer === 'dining' && PlaceClass.searchNearby) {
          const res = await PlaceClass.searchNearby({
            locationRestriction: {
              center: { lat: originLat, lng: originLng },
              radius: 850,
            },
            includedPrimaryTypes: [
              'restaurant',
              'korean_restaurant',
              'chinese_restaurant',
              'japanese_restaurant',
              'italian_restaurant',
              'greek_restaurant',
              'fine_dining_restaurant',
              'cafe',
            ],
            maxResultCount: 20,
            ...(RankPref?.POPULARITY ? { rankPreference: RankPref.POPULARITY } : {}),
            fields: PLACES_FIELDS,
          });
          rawPlaces = res.places ?? [];
        } else if (focusLayer === 'grocery' && PlaceClass.searchNearby) {
          const res = await PlaceClass.searchNearby({
            locationRestriction: {
              center: { lat: originLat, lng: originLng },
              radius: 1150,
            },
            includedPrimaryTypes: [
              'grocery_store',
              'supermarket',
              'asian_grocery_store',
              'market',
            ],
            maxResultCount: 20,
            ...(RankPref?.POPULARITY ? { rankPreference: RankPref.POPULARITY } : {}),
            fields: PLACES_FIELDS,
          });
          rawPlaces = res.places ?? [];
        }

        if (cancelled) return;

        const seenIds: Record<string, boolean> = {};
        const classified: MapPoiItem[] = [];

        for (const item of rawPlaces) {
          const p = item as {
            id?: string;
            displayName?: string | { text?: string };
            priceLevel?: string | number | null;
            primaryType?: string | null;
            primaryTypeDisplayName?: string | { text?: string } | null;
            types?: string[] | null;
            rating?: number | null;
            userRatingCount?: number | null;
            formattedAddress?: string | null;
            googleMapsURI?: string | null;
            location?: unknown;
          };
          const coords = extractLatLng(p.location);
          const id = p.id ?? (coords ? `${coords.lat.toFixed(5)},${coords.lng.toFixed(5)}` : '');
          if (!coords || !id || seenIds[id]) continue;
          seenIds[id] = true;

          const displayName =
            typeof p.displayName === 'string'
              ? p.displayName
              : p.displayName?.text ?? null;
          const primaryTypeDisplayName =
            typeof p.primaryTypeDisplayName === 'string'
              ? p.primaryTypeDisplayName
              : p.primaryTypeDisplayName?.text ?? null;

          const rawInput: RawGooglePlaceInput = {
            id,
            displayName,
            priceLevel: p.priceLevel,
            primaryType: p.primaryType,
            primaryTypeDisplayName,
            types: p.types,
            rating: p.rating,
            userRatingCount: p.userRatingCount,
            formattedAddress: p.formattedAddress,
            googleMapsURI: p.googleMapsURI,
            lat: coords.lat,
            lng: coords.lng,
          };

          classified.push(
            focusLayer === 'dining'
              ? classifyDiningPoi(rawInput, originLat, originLng)
              : classifyGroceryPoi(rawInput, originLat, originLng)
          );
        }

        cacheRef.current[queryKey] = classified;
        onPoisLoaded(classified);
        onErrorChange(classified.length === 0 ? 'No nearby results found in this radius.' : null);
      } catch (err) {
        if (cancelled) return;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          onErrorChange('Google Places quota reached for this session.');
        } else {
          onErrorChange('Live Places data unavailable for this area right now.');
        }
        onPoisLoaded([]);
      } finally {
        inFlightRef.current = false;
        if (!cancelled) {
          onLoadingChange(false);
        }
      }
    };

    void runFetch();

    return () => {
      cancelled = true;
    };
  }, [
    selectedId,
    originLat,
    originLng,
    focusLayer,
    michelinFocus,
    placesLib,
  ]);

  return null;
};

/**
 * Renders live Google Maps Routes API (`Route.computeRoutes`) commute path in Commute mode,
 * with cached results, clean polyline cleanup, and graceful visual fallback if a travel mode is unavailable.
 */
interface MapPolylineHandle {
  setMap: (target: unknown) => void;
}

const LiveCommuteRouteLayer: React.FC<{
  active: boolean;
  selectedScored: ScoredNeighborhood | undefined;
  commuteAnchor: CommuteAnchorId;
  travelMode: TravelModeOption;
  onRouteSummary: (summary: RouteSummaryInfo | null) => void;
}> = ({ active, selectedScored, commuteAnchor, travelMode, onRouteSummary }) => {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<MapPolylineHandle[]>([]);
  const routeCacheRef = useRef<
    Record<string, { path: Array<{ lat: number; lng: number }>; summary: RouteSummaryInfo }>
  >({});
  const inFlightRef = useRef<boolean>(false);
  const lastFetchedKeyRef = useRef<string | null>(null);

  const clearPolylines = useCallback(() => {
    for (const p of polylinesRef.current) {
      p.setMap(null);
    }
    polylinesRef.current = [];
  }, []);

  const drawPath = useCallback(
    (path: Array<{ lat: number; lng: number }>, mode: TravelModeOption, isFallback: boolean) => {
      if (!map || !mapsLib || path.length < 2) return;
      clearPolylines();

      const PolylineCtor = (mapsLib as unknown as {
        Polyline?: new (opts: Record<string, unknown>) => MapPolylineHandle;
      }).Polyline;
      if (!PolylineCtor) return;

      const outer = new PolylineCtor({
        path,
        strokeColor: '#0F172A',
        strokeOpacity: isFallback ? 0.35 : 0.7,
        strokeWeight: 7,
        zIndex: 18,
        map,
      });

      const inner = new PolylineCtor({
        path,
        strokeColor: mode === 'TRANSIT' ? '#C83228' : '#0D9488',
        strokeOpacity: 0.95,
        strokeWeight: 4,
        zIndex: 19,
        ...(isFallback
          ? {
              strokeOpacity: 0,
              icons: [
                {
                  icon: {
                    path: 'M 0,-1 0,1',
                    strokeOpacity: 1,
                    strokeColor: mode === 'TRANSIT' ? '#C83228' : '#0D9488',
                    scale: 3.5,
                  },
                  offset: '0',
                  repeat: '14px',
                },
              ],
            }
          : {}),
        map,
      });

      polylinesRef.current = [outer, inner];
    },
    [map, mapsLib, clearPolylines]
  );

  const selectedId = selectedScored?.neighborhood.id ?? null;
  const originLat = selectedScored?.neighborhood.lat ?? 0;
  const originLng = selectedScored?.neighborhood.lng ?? 0;

  useEffect(() => {
    if (!active || !map || !selectedScored || !selectedId) {
      clearPolylines();
      onRouteSummary(null);
      return;
    }

    const anchor = MAP_LANDMARKS.find((l) => l.id === commuteAnchor) ?? MAP_LANDMARKS[2];
    const cacheKey = `${selectedId}:${commuteAnchor}:${travelMode}`;

    const cached = routeCacheRef.current[cacheKey];
    if (cached) {
      drawPath(cached.path, travelMode, !cached.summary.isLiveRoute);
      onRouteSummary(cached.summary);
      return;
    }

    if (!routesLib || inFlightRef.current || lastFetchedKeyRef.current === cacheKey) {
      return;
    }

    let cancelled = false;
    inFlightRef.current = true;
    lastFetchedKeyRef.current = cacheKey;

    const fallbackSummary = (): {
      path: Array<{ lat: number; lng: number }>;
      summary: RouteSummaryInfo;
    } => {
      const midLat = (originLat + anchor.lat) / 2 + 0.0012;
      const midLng = (originLng + anchor.lng) / 2 - 0.0012;
      const estMins = getCommuteMinutes(selectedScored.neighborhood, commuteAnchor);
      const walkEst = Math.round(estMins * 1.9);
      const approxMeters = Math.max(
        400,
        Math.round(
          Math.hypot((anchor.lat - originLat) * 111000, (anchor.lng - originLng) * 80500) * 1.25
        )
      );
      return {
        path: [
          { lat: originLat, lng: originLng },
          { lat: midLat, lng: midLng },
          { lat: anchor.lat, lng: anchor.lng },
        ],
        summary: {
          distanceMeters: approxMeters,
          durationMinutes: travelMode === 'WALKING' ? walkEst : estMins,
          travelMode,
          isLiveRoute: false,
        },
      };
    };

    const runRoute = async () => {
      try {
        const RouteClass = (routesLib as unknown as {
          Route?: {
            computeRoutes?: (req: Record<string, unknown>) => Promise<{
              routes?: Array<{
                path?: unknown[];
                distanceMeters?: number;
                durationMillis?: number;
              }>;
            }>;
          };
        }).Route;

        if (!RouteClass?.computeRoutes) {
          throw new Error('Route.computeRoutes unavailable');
        }

        const { routes } = await RouteClass.computeRoutes({
          origin: { lat: originLat, lng: originLng },
          destination: { lat: anchor.lat, lng: anchor.lng },
          travelMode,
          fields: ['path', 'distanceMeters', 'durationMillis'],
        });

        if (cancelled) return;

        const first = routes?.[0];
        const parsedPath = (first?.path ?? [])
          .map(extractLatLng)
          .filter((pt): pt is { lat: number; lng: number } => pt !== null);

        if (parsedPath.length >= 2) {
          const summary: RouteSummaryInfo = {
            distanceMeters: first?.distanceMeters ?? 1200,
            durationMinutes: Math.max(
              1,
              Math.round((first?.durationMillis ?? 600000) / 60000)
            ),
            travelMode,
            isLiveRoute: true,
          };
          routeCacheRef.current[cacheKey] = { path: parsedPath, summary };
          drawPath(parsedPath, travelMode, false);
          onRouteSummary(summary);
        } else {
          const fb = fallbackSummary();
          routeCacheRef.current[cacheKey] = fb;
          drawPath(fb.path, travelMode, true);
          onRouteSummary(fb.summary);
        }
      } catch (err) {
        if (cancelled) return;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        const fb = fallbackSummary();
        routeCacheRef.current[cacheKey] = fb;
        drawPath(fb.path, travelMode, true);
        onRouteSummary(fb.summary);
      } finally {
        inFlightRef.current = false;
      }
    };

    void runRoute();

    return () => {
      cancelled = true;
    };
  }, [
    active,
    map,
    routesLib,
    selectedId,
    originLat,
    originLng,
    commuteAnchor,
    travelMode,
    clearPolylines,
    drawPath,
  ]);

  useEffect(() => {
    return () => {
      clearPolylines();
    };
  }, [clearPolylines]);

  return null;
};

export const GoogleTorontoMap: React.FC<GoogleTorontoMapProps> = ({
  scoredNeighborhoods,
  selectedId,
  commuteAnchor,
  housingMode,
  focusLayer,
  onFocusLayerChange,
  onCommuteAnchorChange,
  onSelectNeighborhood,
  onJumpToInspector,
}) => {
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() ?? '';

  // 3D Camera state
  const [is3D, setIs3D] = useState<boolean>(true);
  const [heading, setHeading] = useState<number>(DEFAULT_HEADING);
  const [recenterSignal, setRecenterSignal] = useState<number>(0);

  // Layer sub-filters & spotlight state
  const [travelMode, setTravelMode] = useState<TravelModeOption>('TRANSIT');
  const [routeSummary, setRouteSummary] = useState<RouteSummaryInfo | null>(null);
  const [activeDiningTier, setActiveDiningTier] = useState<DiningTier | 'all'>('all');
  const [activeGroceryTier, setActiveGroceryTier] = useState<GroceryTier | 'all'>('all');
  const [michelinFocus, setMichelinFocus] = useState<boolean>(false);

  // Live Google Places results
  const [pois, setPois] = useState<MapPoiItem[]>([]);
  const [isLoadingPois, setIsLoadingPois] = useState<boolean>(false);
  const [poiError, setPoiError] = useState<string | null>(null);
  const [spotlightPoiId, setSpotlightPoiId] = useState<string | null>(null);

  const selectedScored = scoredNeighborhoods.find((s) => s.neighborhood.id === selectedId);
  const targetLat = selectedScored?.neighborhood.lat ?? DEFAULT_CENTER.lat;
  const targetLng = selectedScored?.neighborhood.lng ?? DEFAULT_CENTER.lng;

  // Clear clicked POI spotlight whenever layer, condo, or tier filter changes
  useEffect(() => {
    setSpotlightPoiId(null);
  }, [focusLayer, selectedId, activeDiningTier, activeGroceryTier, michelinFocus]);

  const visiblePois = useMemo(() => {
    if (focusLayer === 'dining') {
      if (activeDiningTier === 'all') return pois;
      return pois.filter((p) => p.tier === activeDiningTier);
    }
    if (focusLayer === 'grocery') {
      if (activeGroceryTier === 'all') return pois;
      return pois.filter((p) => p.tier === activeGroceryTier);
    }
    return [];
  }, [focusLayer, pois, activeDiningTier, activeGroceryTier]);

  const spotlightPoi = useMemo(
    () => visiblePois.find((p) => p.id === spotlightPoiId) ?? null,
    [visiblePois, spotlightPoiId]
  );

  const handleFocusLayerChange = useCallback(
    (layer: MapFocusLayer) => {
      onFocusLayerChange(layer);
      setSpotlightPoiId(null);
    },
    [onFocusLayerChange]
  );

  if (!apiKey) {
    return (
      <div className="h-[600px] lg:h-[calc(100vh-11rem)] min-h-[540px] w-full flex flex-col items-center justify-center bg-[#F4F5F6] p-6 text-center space-y-2">
        <p className="text-sm font-semibold text-slate-900">Google Maps API key not configured</p>
        <p className="text-xs text-slate-600 max-w-md">
          Set <code className="font-mono">VITE_GOOGLE_MAPS_API_KEY</code> to enable the 3D Interactive
          Toronto Map.
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-[600px] lg:h-[calc(100vh-11rem)] min-h-[540px] w-full bg-[#ECEFF3] overflow-hidden">
      <APIProvider
        apiKey={apiKey}
        libraries={['marker', 'places', 'routes']}
        language="en"
        region="CA"
      >
        <GoogleMap
          mapId="DEMO_MAP_ID"
          renderingType="VECTOR"
          defaultCenter={DEFAULT_CENTER}
          defaultZoom={15}
          defaultTilt={DEFAULT_TILT}
          defaultHeading={DEFAULT_HEADING}
          tiltInteractionEnabled
          headingInteractionEnabled
          gestureHandling="greedy"
          streetViewControl={false}
          mapTypeControl={false}
          fullscreenControl={false}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          onClick={() => setSpotlightPoiId(null)}
          style={{ width: '100%', height: '100%' }}
        >
          <Camera3DController
            targetLat={targetLat}
            targetLng={targetLng}
            selectedId={selectedId}
            focusLayer={focusLayer}
            commuteAnchor={commuteAnchor}
            spotlightPoi={spotlightPoi}
            is3D={is3D}
            heading={heading}
            recenterSignal={recenterSignal}
          />

          <LivePlacesFetcher
            selectedId={selectedId}
            originLat={targetLat}
            originLng={targetLng}
            focusLayer={focusLayer}
            michelinFocus={michelinFocus}
            onPoisLoaded={setPois}
            onLoadingChange={setIsLoadingPois}
            onErrorChange={setPoiError}
          />

          <LiveCommuteRouteLayer
            active={focusLayer === 'commute'}
            selectedScored={selectedScored}
            commuteAnchor={commuteAnchor}
            travelMode={travelMode}
            onRouteSummary={setRouteSummary}
          />

          {/* Commute Anchor Landmarks (dimmed cleanly in background during Dining/Grocery/Spotlight) */}
          {MAP_LANDMARKS.map((lm) => {
            const isTargetAnchor = lm.id === commuteAnchor;
            const anchorOpacity =
              spotlightPoiId
                ? 0.2
                : focusLayer === 'commute'
                  ? isTargetAnchor
                    ? 1
                    : 0.28
                  : focusLayer === 'overview'
                    ? isTargetAnchor
                      ? 0.95
                      : 0.55
                    : 0.22;

            return (
              <AdvancedMarker
                key={lm.id}
                position={{ lat: lm.lat, lng: lm.lng }}
                zIndex={focusLayer === 'commute' && isTargetAnchor ? 48 : 8}
                onClick={() => {
                  onCommuteAnchorChange(lm.id);
                  if (focusLayer !== 'commute') {
                    onFocusLayerChange('commute');
                  }
                }}
                title={lm.label}
              >
                <div
                  style={{ opacity: anchorOpacity }}
                  className={`px-2 py-0.5 rounded-md border text-[10px] font-bold whitespace-nowrap shadow-xs transition-all duration-200 cursor-pointer ${
                    isTargetAnchor
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white/95 text-slate-600 border-slate-300 hover:border-slate-900'
                  }`}
                >
                  {lm.shortLabel}
                </div>
              </AdvancedMarker>
            );
          })}

          {/* 3D-Extruded Condo & Neighbourhood Vertical Bar-Fill Score Columns */}
          {scoredNeighborhoods.map((item) => {
            const { neighborhood, totalScore, rank } = item;
            const isSelected = selectedId === neighborhood.id;
            const isTop3 = rank <= 3;
            const fillPct = Math.max(16, Math.min(100, Math.round(totalScore)));

            const emphasis = getCondoEmphasis({
              condoId: neighborhood.id,
              selectedCondoId: selectedId,
              focusLayer,
              spotlightPoiId,
              isTop3,
            });

            const fillColor = isSelected || isTop3 ? '#C83228' : '#334155';
            const sideFillColor = isSelected || isTop3 ? '#991B1B' : '#1E293B';

            return (
              <AdvancedMarker
                key={neighborhood.id}
                position={{ lat: neighborhood.lat, lng: neighborhood.lng }}
                zIndex={emphasis.zIndex}
                onClick={() => {
                  onSelectNeighborhood(neighborhood.id);
                  setSpotlightPoiId(null);
                }}
                title={`${neighborhood.name} — Fit Score ${totalScore.toFixed(1)}`}
              >
                <div
                  style={{
                    opacity: emphasis.opacity,
                    transform: `scale(${emphasis.scale})`,
                  }}
                  className="flex flex-col items-center cursor-pointer group transition-all duration-200 origin-bottom"
                >
                  {/* Condo Tag */}
                  <div
                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap mb-1 border shadow-xs transition-colors ${
                      isSelected
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white/95 text-slate-800 border-slate-300 group-hover:border-slate-900'
                    }`}
                  >
                    {neighborhood.shortMapName}
                  </div>

                  {/* 3D-Extruded Vertical Bar-Fill Pillar (柱状图填充) */}
                  <div className="relative flex items-end">
                    {/* Front bar face */}
                    <div
                      className={`relative w-5 h-12 rounded-tl-[3px] rounded-bl-[2px] border-[1.5px] bg-white overflow-hidden shadow-md ${
                        isSelected
                          ? 'border-slate-900 ring-2 ring-[#C83228]'
                          : isTop3
                            ? 'border-[#C83228]'
                            : 'border-slate-500 group-hover:border-slate-900'
                      }`}
                    >
                      <div
                        className="absolute bottom-0 left-0 right-0 transition-all duration-300"
                        style={{ height: `${fillPct}%`, backgroundColor: fillColor }}
                      />
                    </div>
                    {/* Subtle 3D side bevel face */}
                    <div
                      className="relative w-1.5 h-12 bg-slate-200 border-y border-r border-slate-400/80 overflow-hidden origin-left -skew-y-[32deg] -translate-y-[1px]"
                      aria-hidden="true"
                    >
                      <div
                        className="absolute bottom-0 left-0 right-0 transition-all duration-300"
                        style={{ height: `${fillPct}%`, backgroundColor: sideFillColor }}
                      />
                    </div>
                  </div>

                  {/* Ground contact shadow */}
                  <div
                    className="w-6 h-1.5 rounded-full bg-slate-900/20 blur-[1px] -mt-0.5"
                    aria-hidden="true"
                  />
                </div>
              </AdvancedMarker>
            );
          })}

          {/* Color-Coded Live Dining & Grocery POI Icons with Click-to-Spotlight */}
          {visiblePois.map((poi) => {
            const meta =
              poi.category === 'dining'
                ? DINING_TIER_META[poi.tier as DiningTier]
                : GROCERY_TIER_META[poi.tier as GroceryTier];

            const emphasis = getPoiEmphasis({
              poiId: poi.id,
              spotlightPoiId,
              isMichelin: poi.isMichelinRecognized,
            });

            return (
              <AdvancedMarker
                key={poi.id}
                position={{ lat: poi.lat, lng: poi.lng }}
                zIndex={emphasis.zIndex}
                onClick={() => {
                  setSpotlightPoiId((curr) => (curr === poi.id ? null : poi.id));
                }}
                title={`${poi.name} (${meta.label})`}
              >
                <div
                  style={{
                    opacity: emphasis.opacity,
                    transform: `scale(${emphasis.scale})`,
                  }}
                  className="flex flex-col items-center cursor-pointer transition-all duration-200 origin-bottom group"
                >
                  {/* Name tag shown cleanly when spotlighted or Michelin */}
                  {(emphasis.isSpotlight || poi.isMichelinRecognized) && (
                    <div
                      className="mb-1 px-2 py-0.5 rounded-md text-[10px] font-bold whitespace-nowrap shadow-md border border-white/90 text-white"
                      style={{ backgroundColor: meta.color }}
                    >
                      {poi.isMichelinRecognized ? '★ ' : ''}
                      {poi.name.length > 22 ? `${poi.name.slice(0, 21)}…` : poi.name}
                    </div>
                  )}

                  {/* Color-coded POI icon disc */}
                  <div
                    className={`relative flex items-center justify-center rounded-full border-2 border-white shadow-md transition-shadow ${
                      emphasis.isSpotlight
                        ? 'w-9 h-9 ring-4 ring-white/95 shadow-xl'
                        : 'w-7 h-7 group-hover:scale-110'
                    }`}
                    style={{
                      backgroundColor: meta.color,
                      boxShadow: poi.isMichelinRecognized
                        ? '0 0 0 2px #F59E0B, 0 4px 10px rgba(15,23,42,0.35)'
                        : undefined,
                    }}
                  >
                    {poi.isMichelinRecognized ? (
                      <Award className="w-4 h-4 text-amber-300" aria-hidden="true" />
                    ) : poi.category === 'dining' ? (
                      <Utensils className="w-3.5 h-3.5 text-white" aria-hidden="true" />
                    ) : (
                      <ShoppingBag className="w-3.5 h-3.5 text-white" aria-hidden="true" />
                    )}

                    {/* Micro price / market badge tucked on corner */}
                    <span className="absolute -bottom-1.5 -right-2 px-1 py-0 rounded bg-white text-[8.5px] font-mono font-bold text-slate-900 border border-slate-200 shadow-2xs leading-tight">
                      {poi.category === 'dining'
                        ? poi.priceLevelLabel
                        : poi.tier === 'korean-asian'
                          ? 'KR/AS'
                          : poi.tier === 'organic-luxury'
                            ? 'ORG'
                            : poi.tier === 'artisanal'
                              ? 'ART'
                              : 'MKT'}
                    </span>
                  </div>
                </div>
              </AdvancedMarker>
            );
          })}
        </GoogleMap>
      </APIProvider>

      <MapOverlays
        focusLayer={focusLayer}
        onFocusLayerChange={handleFocusLayerChange}
        commuteAnchor={commuteAnchor}
        onCommuteAnchorChange={onCommuteAnchorChange}
        travelMode={travelMode}
        onTravelModeChange={setTravelMode}
        routeSummary={routeSummary}
        activeDiningTier={activeDiningTier}
        onDiningTierChange={setActiveDiningTier}
        activeGroceryTier={activeGroceryTier}
        onGroceryTierChange={setActiveGroceryTier}
        michelinFocus={michelinFocus}
        onToggleMichelinFocus={() => setMichelinFocus((v) => !v)}
        pois={pois}
        isLoadingPois={isLoadingPois}
        poiError={poiError}
        spotlightPoi={spotlightPoi}
        onClearSpotlight={() => setSpotlightPoiId(null)}
        selectedScored={selectedScored}
        housingMode={housingMode}
        is3D={is3D}
        onToggle3D={() => setIs3D((v) => !v)}
        onRotate={(delta) => setHeading((h) => (h + delta + 360) % 360)}
        onRecenter={() => setRecenterSignal((s) => s + 1)}
        onJumpToInspector={onJumpToInspector}
      />
    </div>
  );
};
