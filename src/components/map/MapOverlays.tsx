import React from 'react';
import {
  ArrowDown,
  Award,
  ExternalLink,
  Footprints,
  Layers,
  LocateFixed,
  Navigation,
  RotateCcw,
  RotateCw,
  ShoppingBag,
  Star,
  TrainFront,
  Utensils,
  X,
} from 'lucide-react';
import { MAP_LANDMARKS } from '../../data/torontoNeighborhoods';
import type {
  CommuteAnchorId,
  HousingMode,
  ScoredNeighborhood,
} from '../../types/housing';
import type {
  DiningTier,
  GroceryTier,
  MapFocusLayer,
  MapPoiItem,
  RouteSummaryInfo,
  TravelModeOption,
} from '../../types/mapLayers';
import {
  DINING_TIERS_ORDERED,
  DINING_TIER_META,
  GROCERY_TIERS_ORDERED,
  GROCERY_TIER_META,
} from '../../utils/poiClassifier';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsPlaceUrl,
  formatCurrencyCad,
  getCommuteMinutes,
} from '../../utils/scoring';
import { ScoreDots } from '../ScoreDots';

interface MapOverlaysProps {
  focusLayer: MapFocusLayer;
  onFocusLayerChange: (layer: MapFocusLayer) => void;
  commuteAnchor: CommuteAnchorId;
  onCommuteAnchorChange: (anchor: CommuteAnchorId) => void;
  travelMode: TravelModeOption;
  onTravelModeChange: (mode: TravelModeOption) => void;
  routeSummary: RouteSummaryInfo | null;
  activeDiningTier: DiningTier | 'all';
  onDiningTierChange: (tier: DiningTier | 'all') => void;
  activeGroceryTier: GroceryTier | 'all';
  onGroceryTierChange: (tier: GroceryTier | 'all') => void;
  michelinFocus: boolean;
  onToggleMichelinFocus: () => void;
  pois: MapPoiItem[];
  isLoadingPois: boolean;
  poiError: string | null;
  spotlightPoi: MapPoiItem | null;
  onClearSpotlight: () => void;
  selectedScored: ScoredNeighborhood | undefined;
  housingMode: HousingMode;
  is3D: boolean;
  onToggle3D: () => void;
  onRotate: (deltaDeg: number) => void;
  onRecenter: () => void;
  onJumpToInspector?: () => void;
}

const LAYER_TABS: Array<{
  id: MapFocusLayer;
  label: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'overview', label: '3D Overview', Icon: Layers },
  { id: 'commute', label: 'Commute', Icon: TrainFront },
  { id: 'dining', label: 'Dining & Michelin', Icon: Utensils },
  { id: 'grocery', label: 'Groceries', Icon: ShoppingBag },
];

export const MapOverlays: React.FC<MapOverlaysProps> = ({
  focusLayer,
  onFocusLayerChange,
  commuteAnchor,
  onCommuteAnchorChange,
  travelMode,
  onTravelModeChange,
  routeSummary,
  activeDiningTier,
  onDiningTierChange,
  activeGroceryTier,
  onGroceryTierChange,
  michelinFocus,
  onToggleMichelinFocus,
  pois,
  isLoadingPois,
  poiError,
  spotlightPoi,
  onClearSpotlight,
  selectedScored,
  housingMode,
  is3D,
  onToggle3D,
  onRotate,
  onRecenter,
  onJumpToInspector,
}) => {
  const activeLandmark =
    MAP_LANDMARKS.find((l) => l.id === commuteAnchor) ?? MAP_LANDMARKS[2];

  const diningCounts = pois.reduce<Record<string, number>>((acc, item) => {
    acc[item.tier] = (acc[item.tier] ?? 0) + 1;
    return acc;
  }, {});

  const groceryCounts = pois.reduce<Record<string, number>>((acc, item) => {
    acc[item.tier] = (acc[item.tier] ?? 0) + 1;
    return acc;
  }, {});

  const spotlightMeta = spotlightPoi
    ? spotlightPoi.category === 'dining'
      ? DINING_TIER_META[spotlightPoi.tier as DiningTier]
      : GROCERY_TIER_META[spotlightPoi.tier as GroceryTier]
    : null;

  return (
    <>
      {/* Top-Left Floating Google-Maps-Style Layer & Sub-Filter Bar */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 z-20 flex flex-col items-start gap-2">
        {/* Primary Layer Switcher */}
        <div
          className="pointer-events-auto inline-flex flex-wrap items-center gap-1 bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-xl p-1 shadow-md"
          role="group"
          aria-label="3D Map focus layers"
        >
          {LAYER_TABS.map(({ id, label, Icon }) => {
            const active = focusLayer === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onFocusLayerChange(id)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </div>

        {/* Context Row: Commute Controls */}
        {focusLayer === 'commute' && (
          <div className="pointer-events-auto flex flex-wrap items-center gap-2 bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-xl px-2.5 py-1.5 shadow-sm text-xs">
            <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
              Anchor:
            </span>
            <div className="inline-flex items-center gap-1" role="group" aria-label="Commute anchor">
              {MAP_LANDMARKS.map((lm) => {
                const active = commuteAnchor === lm.id;
                return (
                  <button
                    key={lm.id}
                    type="button"
                    onClick={() => onCommuteAnchorChange(lm.id)}
                    aria-pressed={active}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#C83228] text-white border-[#C83228]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {lm.shortLabel}
                  </button>
                );
              })}
            </div>

            <span className="h-4 w-px bg-slate-200 hidden sm:inline-block" aria-hidden="true" />

            <div className="inline-flex items-center gap-1" role="group" aria-label="Travel mode">
              <button
                type="button"
                onClick={() => onTravelModeChange('TRANSIT')}
                aria-pressed={travelMode === 'TRANSIT'}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  travelMode === 'TRANSIT'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                }`}
              >
                <TrainFront className="w-3 h-3" aria-hidden="true" />
                Transit
              </button>
              <button
                type="button"
                onClick={() => onTravelModeChange('WALKING')}
                aria-pressed={travelMode === 'WALKING'}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  travelMode === 'WALKING'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                }`}
              >
                <Footprints className="w-3 h-3" aria-hidden="true" />
                Walk
              </button>
            </div>

            {routeSummary && (
              <div className="inline-flex items-center gap-1.5 pl-1 text-[11px] text-slate-700 font-medium whitespace-nowrap">
                <span className="font-mono tabular-nums font-bold text-[#C83228]">
                  {routeSummary.durationMinutes} min
                </span>
                <span className="text-slate-400">·</span>
                <span className="font-mono tabular-nums text-slate-600">
                  {(routeSummary.distanceMeters / 1000).toFixed(1)} km
                </span>
              </div>
            )}
          </div>
        )}

        {/* Context Row: Dining Price Tiers & Michelin Focus */}
        {focusLayer === 'dining' && (
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-xl px-2.5 py-1.5 shadow-sm">
            <button
              type="button"
              onClick={() => onDiningTierChange('all')}
              aria-pressed={activeDiningTier === 'all'}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeDiningTier === 'all'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
              }`}
            >
              All ({pois.length})
            </button>

            {DINING_TIERS_ORDERED.map((tierId) => {
              const meta = DINING_TIER_META[tierId];
              const active = activeDiningTier === tierId;
              const count = diningCounts[tierId] ?? 0;
              return (
                <button
                  key={tierId}
                  type="button"
                  onClick={() => onDiningTierChange(active ? 'all' : tierId)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-white border-transparent shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                  }`}
                  style={active ? { backgroundColor: meta.color } : undefined}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/80"
                    style={{ backgroundColor: active ? '#FFFFFF' : meta.color }}
                    aria-hidden="true"
                  />
                  <span>{meta.shortLabel}</span>
                  <span className={`font-mono text-[10px] ${active ? 'text-white/85' : 'text-slate-400'}`}>
                    {count}
                  </span>
                </button>
              );
            })}

            <span className="h-4 w-px bg-slate-200 hidden sm:inline-block" aria-hidden="true" />

            <button
              type="button"
              onClick={onToggleMichelinFocus}
              aria-pressed={michelinFocus}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                michelinFocus
                  ? 'bg-[#881337] text-white border-[#881337]'
                  : 'bg-[#FFF1F2] text-[#881337] border-[#FECDD3] hover:border-[#881337]'
              }`}
            >
              <Award className="w-3 h-3" aria-hidden="true" />
              Michelin Search
            </button>

            {isLoadingPois && (
              <span className="text-[11px] text-slate-500 pl-1 whitespace-nowrap">
                Loading places...
              </span>
            )}
            {poiError && !isLoadingPois && (
              <span className="text-[11px] text-[#C83228] pl-1">{poiError}</span>
            )}
          </div>
        )}

        {/* Context Row: Grocery Market Types */}
        {focusLayer === 'grocery' && (
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-xl px-2.5 py-1.5 shadow-sm">
            <button
              type="button"
              onClick={() => onGroceryTierChange('all')}
              aria-pressed={activeGroceryTier === 'all'}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeGroceryTier === 'all'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
              }`}
            >
              All Markets ({pois.length})
            </button>

            {GROCERY_TIERS_ORDERED.map((tierId) => {
              const meta = GROCERY_TIER_META[tierId];
              const active = activeGroceryTier === tierId;
              const count = groceryCounts[tierId] ?? 0;
              return (
                <button
                  key={tierId}
                  type="button"
                  onClick={() => onGroceryTierChange(active ? 'all' : tierId)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-white border-transparent shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                  }`}
                  style={active ? { backgroundColor: meta.color } : undefined}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/80"
                    style={{ backgroundColor: active ? '#FFFFFF' : meta.color }}
                    aria-hidden="true"
                  />
                  <span>{meta.shortLabel}</span>
                  <span className={`font-mono text-[10px] ${active ? 'text-white/85' : 'text-slate-400'}`}>
                    {count}
                  </span>
                </button>
              );
            })}

            {isLoadingPois && (
              <span className="text-[11px] text-slate-500 pl-1 whitespace-nowrap">
                Loading markets...
              </span>
            )}
            {poiError && !isLoadingPois && (
              <span className="text-[11px] text-[#C83228] pl-1">{poiError}</span>
            )}
          </div>
        )}
      </div>

      {/* Bottom-Right Floating 3D Camera Controls */}
      <div
        className="pointer-events-auto absolute bottom-4 right-3 z-20 flex flex-col gap-1 bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-xl p-1 shadow-md"
        role="group"
        aria-label="3D map camera controls"
      >
        <button
          type="button"
          onClick={onToggle3D}
          aria-pressed={is3D}
          title={is3D ? 'Switch to 2D Top-Down View' : 'Switch to 3D Tilted Buildings View'}
          className={`px-2 py-1.5 rounded-lg text-[11px] font-mono font-bold transition-colors cursor-pointer ${
            is3D
              ? 'bg-slate-900 text-white'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          {is3D ? '3D' : '2D'}
        </button>
        <button
          type="button"
          onClick={() => onRotate(-25)}
          title="Rotate 3D map counter-clockwise"
          aria-label="Rotate map left"
          className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer flex items-center justify-center"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onRotate(25)}
          title="Rotate 3D map clockwise"
          aria-label="Rotate map right"
          className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer flex items-center justify-center"
        >
          <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onRecenter}
          title="Recenter on selected condo"
          aria-label="Recenter camera on selected condo"
          className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer flex items-center justify-center"
        >
          <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Bottom-Left Floating Spotlight Card (Clicked POI OR Active Condo Summary) */}
      <div className="pointer-events-none absolute bottom-4 left-3 z-20 max-w-[330px] w-[calc(100%-5rem)]">
        {spotlightPoi && spotlightMeta ? (
          <div className="pointer-events-auto bg-white/98 backdrop-blur-md border border-slate-200 rounded-xl shadow-lg overflow-hidden">
            {/* Color tier top bar */}
            <div className="h-1.5 w-full" style={{ backgroundColor: spotlightMeta.color }} />
            <div className="p-3.5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className="text-[10.5px] font-bold uppercase tracking-wide"
                      style={{ color: spotlightMeta.color }}
                    >
                      {spotlightPoi.isMichelinRecognized && spotlightPoi.priceLevelLabel !== '$$$$'
                        ? `Michelin Guide (${spotlightPoi.priceLevelLabel})`
                        : spotlightMeta.label}
                    </span>
                    {spotlightPoi.isMichelinRecognized && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#881337]">
                        <Award className="w-3 h-3" aria-hidden="true" />
                        Michelin
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-sm font-bold text-slate-900 leading-snug mt-0.5">
                    {spotlightPoi.name}
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    {spotlightPoi.cuisineOrMarketTag} · {spotlightPoi.address}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onClearSpotlight}
                  aria-label="Close spotlight and show all pins"
                  className="p-1 rounded-md text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
                <div className="flex items-center gap-2">
                  {spotlightPoi.rating !== null && (
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-900 font-mono tabular-nums">
                      <Star
                        className="w-3.5 h-3.5 fill-amber-400 text-amber-500"
                        aria-hidden="true"
                      />
                      {spotlightPoi.rating.toFixed(1)}
                      {spotlightPoi.userRatingCount !== null && (
                        <span className="font-sans font-normal text-[11px] text-slate-400">
                          ({spotlightPoi.userRatingCount.toLocaleString()})
                        </span>
                      )}
                    </span>
                  )}
                  <span className="font-mono text-[11px] font-semibold text-slate-600">
                    {spotlightPoi.priceLevelLabel}
                  </span>
                </div>

                {selectedScored && (
                  <span className="text-[11px] font-medium text-slate-600 whitespace-nowrap">
                    <span className="font-mono font-bold text-slate-900">
                      {spotlightPoi.walkMinFromCondo} min
                    </span>{' '}
                    walk
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] font-semibold">
                <div className="flex items-center gap-3">
                  <a
                    href={spotlightPoi.googleMapsUri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#C83228] hover:underline focus:outline-none focus-visible:underline"
                  >
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    Google Maps
                  </a>
                  {selectedScored && (
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&origin=${selectedScored.neighborhood.lat},${selectedScored.neighborhood.lng}&destination=${spotlightPoi.lat},${spotlightPoi.lng}&travelmode=walking`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-slate-700 hover:text-slate-900 hover:underline focus:outline-none focus-visible:underline"
                    >
                      <Navigation className="w-3 h-3" aria-hidden="true" />
                      Walk Route
                    </a>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onClearSpotlight}
                  className="text-slate-600 hover:text-slate-900 underline underline-offset-2 cursor-pointer"
                >
                  Show All Pins
                </button>
              </div>
            </div>
          </div>
        ) : (
          selectedScored && (
            <div className="pointer-events-auto bg-white/96 backdrop-blur-md border border-slate-200 rounded-xl shadow-md p-3.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#C83228] truncate">
                    #{selectedScored.rank} Match ·{' '}
                    {selectedScored.neighborhood.propertyKind === 'condo-building'
                      ? selectedScored.neighborhood.developer
                      : selectedScored.neighborhood.districtTag}
                  </div>
                  <div className="font-display text-sm font-bold text-slate-900 leading-snug truncate">
                    {selectedScored.neighborhood.name}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {selectedScored.neighborhood.address}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono tabular-nums text-xs font-bold text-slate-900">
                    {formatCurrencyCad(
                      housingMode === 'rent'
                        ? selectedScored.neighborhood.avgRent1Br
                        : selectedScored.neighborhood.avgBuyPrice,
                      housingMode
                    )}
                  </div>
                  <div className="text-[10.5px] text-slate-500">
                    {getCommuteMinutes(selectedScored.neighborhood, commuteAnchor)} min to{' '}
                    {activeLandmark.shortLabel}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
                <span className="text-[11px] font-medium text-slate-600">Personal Fit</span>
                <ScoreDots score={selectedScored.totalScore} tone="accent" size="sm" />
              </div>

              <div className="flex items-center justify-between gap-3 pt-1.5 border-t border-slate-100 text-[11px] font-semibold">
                <div className="flex items-center gap-3">
                  <a
                    href={buildGoogleMapsPlaceUrl(selectedScored.neighborhood)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#C83228] hover:underline focus:outline-none focus-visible:underline"
                  >
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    Maps
                  </a>
                  <a
                    href={buildGoogleMapsDirectionsUrl(
                      selectedScored.neighborhood,
                      activeLandmark.lat,
                      activeLandmark.lng
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-slate-700 hover:text-slate-900 hover:underline focus:outline-none focus-visible:underline"
                  >
                    <Navigation className="w-3 h-3" aria-hidden="true" />
                    Directions
                  </a>
                </div>

                {onJumpToInspector && (
                  <button
                    type="button"
                    onClick={onJumpToInspector}
                    className="inline-flex items-center gap-1 text-slate-700 hover:text-slate-900 cursor-pointer"
                  >
                    Building Brief
                    <ArrowDown className="w-3 h-3" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          )
        )}
      </div>
    </>
  );
};
