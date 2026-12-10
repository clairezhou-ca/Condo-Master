export type MapFocusLayer = 'overview' | 'commute' | 'dining' | 'grocery';

export type DiningTier = 'michelin-luxury' | 'upscale' | 'midrange' | 'casual';
export type GroceryTier = 'organic-luxury' | 'korean-asian' | 'everyday' | 'artisanal';

export type TravelModeOption = 'TRANSIT' | 'WALKING';

export interface PoiTierVisual {
  id: DiningTier | GroceryTier;
  label: string;
  shortLabel: string;
  priceBadge: string;
  color: string;
  ringColor: string;
  bgTint: string;
  textColor: string;
}

export interface MapPoiItem {
  id: string;
  name: string;
  category: 'dining' | 'grocery';
  tier: DiningTier | GroceryTier;
  cuisineOrMarketTag: string;
  isMichelinRecognized: boolean;
  lat: number;
  lng: number;
  address: string;
  rating: number | null;
  userRatingCount: number | null;
  priceLevelLabel: string;
  googleMapsUri: string;
  walkMinFromCondo: number;
}

export interface RouteSummaryInfo {
  distanceMeters: number;
  durationMinutes: number;
  travelMode: TravelModeOption;
  isLiveRoute: boolean;
}
