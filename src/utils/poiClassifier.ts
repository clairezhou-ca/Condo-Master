import type {
  DiningTier,
  GroceryTier,
  MapFocusLayer,
  MapPoiItem,
  PoiTierVisual,
} from '../types/mapLayers';

export const DINING_TIER_META: Record<DiningTier, PoiTierVisual> = {
  'michelin-luxury': {
    id: 'michelin-luxury',
    label: 'Michelin & Luxury ($$$$)',
    shortLabel: 'Michelin / $$$$',
    priceBadge: '$$$$',
    color: '#881337',
    ringColor: '#F59E0B',
    bgTint: '#FFF1F2',
    textColor: '#881337',
  },
  upscale: {
    id: 'upscale',
    label: 'Upscale & Chef ($$$)',
    shortLabel: 'Upscale $$$',
    priceBadge: '$$$',
    color: '#C83228',
    ringColor: '#FCA5A5',
    bgTint: '#FEF2F2',
    textColor: '#991B1B',
  },
  midrange: {
    id: 'midrange',
    label: 'Mid-Range & Bistro ($$)',
    shortLabel: 'Mid-Range $$',
    priceBadge: '$$',
    color: '#D97706',
    ringColor: '#FCD34D',
    bgTint: '#FFFBEB',
    textColor: '#92400E',
  },
  casual: {
    id: 'casual',
    label: 'Casual & Everyday ($)',
    shortLabel: 'Casual $',
    priceBadge: '$',
    color: '#0D9488',
    ringColor: '#5EEAD4',
    bgTint: '#F0FDFA',
    textColor: '#115E59',
  },
};

export const GROCERY_TIER_META: Record<GroceryTier, PoiTierVisual> = {
  'organic-luxury': {
    id: 'organic-luxury',
    label: 'Organic & Upscale Grocer',
    shortLabel: 'Organic / Luxury',
    priceBadge: 'Organic',
    color: '#047857',
    ringColor: '#6EE7B7',
    bgTint: '#ECFDF5',
    textColor: '#065F46',
  },
  'korean-asian': {
    id: 'korean-asian',
    label: 'Korean & East Asian Market',
    shortLabel: 'Korean / Asian',
    priceBadge: 'Asian',
    color: '#2563EB',
    ringColor: '#93C5FD',
    bgTint: '#EFF6FF',
    textColor: '#1E40AF',
  },
  everyday: {
    id: 'everyday',
    label: 'Everyday Supermarket',
    shortLabel: 'Supermarket',
    priceBadge: 'Market',
    color: '#334155',
    ringColor: '#CBD5E1',
    bgTint: '#F8FAFC',
    textColor: '#1E293B',
  },
  artisanal: {
    id: 'artisanal',
    label: 'Artisanal, Farmers & Bakery',
    shortLabel: 'Artisanal',
    priceBadge: 'Local',
    color: '#B45309',
    ringColor: '#FDE68A',
    bgTint: '#FFFBEB',
    textColor: '#92400E',
  },
};

export const DINING_TIERS_ORDERED: DiningTier[] = [
  'michelin-luxury',
  'upscale',
  'midrange',
  'casual',
];

export const GROCERY_TIERS_ORDERED: GroceryTier[] = [
  'organic-luxury',
  'korean-asian',
  'everyday',
  'artisanal',
];

/**
 * Used strictly to tag real places returned by the live Google Maps Places API
 * if they appear in the Michelin Guide Toronto (Starred / Bib Gourmand / Recommended).
 * Never used to fabricate coordinates or place entries.
 */
const TORONTO_MICHELIN_KEYWORDS = [
  'alo',
  'alobar',
  'sushi masaki saito',
  'edulis',
  'aburi hana',
  'don alfonso',
  'enigma yorkville',
  'frilu',
  'kaiseki yu-zen',
  'kappo sato',
  'osteria giulia',
  'quai',
  'quince',
  'restaurant 20 victoria',
  'shoushin',
  'da nico',
  'cano',
  'canoe',
  'scaramouche',
  'giulietta',
  'bar raval',
  'bar isabel',
  'mimi chinese',
  'sunny’s chinese',
  "sunny's chinese",
  'sunnys chinese',
  'dreyfus',
  'prime seafood palace',
  'enoteca sociale',
  'dai lo',
  'dailo',
  'grey gardens',
  'kiin',
  'pai',
  'fonda balam',
  'r&d',
  'sumilicious',
  'white lily diner',
  'chica',
  'bar prima',
  'casa paco',
  'aldina',
  'la banane',
  'buca',
  'sotto sotto',
  'jacobs & co',
  'blu ristorante',
];

export interface RawGooglePlaceInput {
  id: string;
  displayName?: string | null;
  priceLevel?: string | number | null;
  primaryType?: string | null;
  primaryTypeDisplayName?: string | null;
  types?: string[] | null;
  rating?: number | null;
  userRatingCount?: number | null;
  formattedAddress?: string | null;
  googleMapsURI?: string | null;
  lat: number;
  lng: number;
}

export function normalizePriceLevel(priceLevel: string | number | null | undefined): number {
  if (typeof priceLevel === 'number') {
    if (priceLevel >= 4) return 4;
    if (priceLevel === 3) return 3;
    if (priceLevel === 2) return 2;
    if (priceLevel === 1) return 1;
    return 0;
  }
  if (!priceLevel) return 0;
  const upper = String(priceLevel).toUpperCase();
  if (upper.includes('VERY_EXPENSIVE')) return 4;
  if (upper.includes('INEXPENSIVE') || upper.includes('FREE')) return 1;
  if (upper.includes('EXPENSIVE')) return 3;
  if (upper.includes('MODERATE')) return 2;
  return 0;
}

export function isTorontoMichelinName(displayName: string): boolean {
  const lower = displayName.trim().toLowerCase();
  return TORONTO_MICHELIN_KEYWORDS.some((kw) => {
    if (kw.length <= 3) {
      // Short names like "alo" or "pai" must match as whole word
      return new RegExp(`\\b${kw}\\b`, 'i').test(lower);
    }
    return lower.includes(kw);
  });
}

export function detectCuisineTag(input: RawGooglePlaceInput): string {
  const haystack = [
    input.displayName ?? '',
    input.primaryType ?? '',
    input.primaryTypeDisplayName ?? '',
    ...(input.types ?? []),
  ]
    .join(' ')
    .toLowerCase();

  if (haystack.includes('korean') || haystack.includes('buk chang') || haystack.includes('soondubu') || haystack.includes('kbbq') || haystack.includes('daldongnae') || haystack.includes('bbq chicken')) {
    return 'Korean';
  }
  if (haystack.includes('chinese') || haystack.includes('dim sum') || haystack.includes('cantonese') || haystack.includes('sichuan') || haystack.includes('noodle') || haystack.includes('congee')) {
    return 'Chinese';
  }
  if (haystack.includes('japanese') || haystack.includes('sushi') || haystack.includes('ramen') || haystack.includes('omakase') || haystack.includes('izakaya')) {
    return 'Japanese';
  }
  if (haystack.includes('italian') || haystack.includes('osteria') || haystack.includes('trattoria') || haystack.includes('pizza') || haystack.includes('pasta')) {
    return 'Italian';
  }
  if (haystack.includes('greek') || haystack.includes('souvlaki') || haystack.includes('danforth')) {
    return 'Greek';
  }
  if (haystack.includes('french') || haystack.includes('bistro') || haystack.includes('brasserie')) {
    return 'French';
  }
  if (haystack.includes('vietnamese') || haystack.includes('pho') || haystack.includes('thai')) {
    return 'Southeast Asian';
  }
  if (haystack.includes('fine_dining') || haystack.includes('steak')) {
    return 'Fine Dining';
  }
  if (input.primaryTypeDisplayName && input.primaryTypeDisplayName.trim().length > 0) {
    return input.primaryTypeDisplayName.trim();
  }
  return 'Restaurant';
}

export function estimateWalkMinutes(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const straightMeters = 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  // Manhattan grid factor 1.25x, 78m/min brisk downtown walking speed
  const walkMin = Math.round((straightMeters * 1.25) / 78);
  return Math.max(1, walkMin);
}

export function classifyDiningPoi(
  raw: RawGooglePlaceInput,
  originLat: number,
  originLng: number
): MapPoiItem {
  const name = raw.displayName?.trim() || 'Restaurant';
  const level = normalizePriceLevel(raw.priceLevel);
  const michelinMatch = isTorontoMichelinName(name);
  const primaryLower = (raw.primaryType ?? '').toLowerCase();
  const typesLower = (raw.types ?? []).join(' ').toLowerCase();
  const isFineDiningType =
    primaryLower.includes('fine_dining') ||
    typesLower.includes('fine_dining') ||
    name.toLowerCase().includes('omakase') ||
    name.toLowerCase().includes('kaiseki');

  let tier: DiningTier;
  if (michelinMatch || level >= 4 || (isFineDiningType && (raw.rating ?? 0) >= 4.5)) {
    tier = 'michelin-luxury';
  } else if (level === 3 || isFineDiningType) {
    tier = 'upscale';
  } else if (level === 2) {
    tier = 'midrange';
  } else if (level === 1) {
    tier = 'casual';
  } else {
    // When Google Places omits priceLevel, separate high-rated sit-down bistros vs quick eats cleanly
    tier =
      primaryLower.includes('fast_food') ||
      primaryLower.includes('cafe') ||
      primaryLower.includes('bakery') ||
      primaryLower.includes('meal_takeaway')
        ? 'casual'
        : 'midrange';
  }

  const rawPriceBadge =
    level >= 4
      ? '$$$$'
      : level === 3
        ? '$$$'
        : level === 2
          ? '$$'
          : level === 1
            ? '$'
            : null;
  const priceLevelLabel = rawPriceBadge ?? DINING_TIER_META[tier].priceBadge;
  const cuisine = detectCuisineTag(raw);

  return {
    id: raw.id,
    name,
    category: 'dining',
    tier,
    cuisineOrMarketTag: michelinMatch ? `Michelin Guide · ${cuisine}` : cuisine,
    isMichelinRecognized: michelinMatch,
    lat: raw.lat,
    lng: raw.lng,
    address: raw.formattedAddress?.trim() || 'Downtown Toronto, ON',
    rating: typeof raw.rating === 'number' ? raw.rating : null,
    userRatingCount: typeof raw.userRatingCount === 'number' ? raw.userRatingCount : null,
    priceLevelLabel,
    googleMapsUri:
      raw.googleMapsURI ||
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name + ', Toronto')}`,
    walkMinFromCondo: estimateWalkMinutes(originLat, originLng, raw.lat, raw.lng),
  };
}

export function classifyGroceryPoi(
  raw: RawGooglePlaceInput,
  originLat: number,
  originLng: number
): MapPoiItem {
  const name = raw.displayName?.trim() || 'Market';
  const haystack = [
    name,
    raw.primaryType ?? '',
    raw.primaryTypeDisplayName ?? '',
    ...(raw.types ?? []),
  ]
    .join(' ')
    .toLowerCase();

  let tier: GroceryTier = 'everyday';
  let tag = 'Supermarket';

  if (
    haystack.includes('h mart') ||
    haystack.includes('h-mart') ||
    haystack.includes('pat central') ||
    haystack.includes('pat mart') ||
    haystack.includes('galleria') ||
    haystack.includes('korean')
  ) {
    tier = 'korean-asian';
    tag = 'Korean Market';
  } else if (
    haystack.includes('t&t') ||
    haystack.includes('lucky moose') ||
    haystack.includes('hua sheng') ||
    haystack.includes('kai wei') ||
    haystack.includes('asian_grocery') ||
    haystack.includes('chinatown') ||
    haystack.includes('seoul') ||
    haystack.includes('oriental') ||
    haystack.includes('nations')
  ) {
    tier = 'korean-asian';
    tag = 'Asian Market';
  } else if (
    haystack.includes('whole foods') ||
    haystack.includes('eataly') ||
    haystack.includes('pusateri') ||
    haystack.includes('summerhill market') ||
    haystack.includes('farm boy') ||
    haystack.includes('organic') ||
    haystack.includes('health_food') ||
    haystack.includes('wellington market') ||
    haystack.includes('mcwan') ||
    haystack.includes('mcewan')
  ) {
    tier = 'organic-luxury';
    tag = haystack.includes('eataly')
      ? 'Italian Luxury Market'
      : haystack.includes('whole foods') || haystack.includes('organic')
        ? 'Organic & Luxury Grocer'
        : 'Specialty Upscale Grocer';
  } else if (
    haystack.includes('st. lawrence') ||
    haystack.includes('kensington') ||
    haystack.includes('butcher') ||
    haystack.includes('cheese') ||
    haystack.includes('bakery') ||
    haystack.includes('farmers') ||
    haystack.includes('sanagan') ||
    haystack.includes('fiesta') ||
    haystack.includes('deli') ||
    haystack.includes('fruit market')
  ) {
    tier = 'artisanal';
    tag = 'Artisanal & Community Market';
  } else {
    tier = 'everyday';
    tag =
      haystack.includes('loblaws') ||
      haystack.includes('metro') ||
      haystack.includes('sobeys') ||
      haystack.includes('no frills') ||
      haystack.includes('freshco') ||
      haystack.includes('rabba')
        ? 'Full-Service Supermarket'
        : raw.primaryTypeDisplayName?.trim() || 'Everyday Grocer';
  }

  return {
    id: raw.id,
    name,
    category: 'grocery',
    tier,
    cuisineOrMarketTag: tag,
    isMichelinRecognized: false,
    lat: raw.lat,
    lng: raw.lng,
    address: raw.formattedAddress?.trim() || 'Downtown Toronto, ON',
    rating: typeof raw.rating === 'number' ? raw.rating : null,
    userRatingCount: typeof raw.userRatingCount === 'number' ? raw.userRatingCount : null,
    priceLevelLabel: GROCERY_TIER_META[tier].priceBadge,
    googleMapsUri:
      raw.googleMapsURI ||
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name + ', Toronto')}`,
    walkMinFromCondo: estimateWalkMinutes(originLat, originLng, raw.lat, raw.lng),
  };
}

export interface MarkerVisualEmphasis {
  opacity: number;
  scale: number;
  isSpotlight: boolean;
  zIndex: number;
}

/**
 * Computes Google-Maps-style focus vs background dimming:
 * - When a specific POI icon is clicked (`spotlightPoiId`), ONLY that POI + its parent condo stay bright;
 *   every other POI and background condo smoothly dims to background.
 * - When a factor layer (`commute`, `dining`, `grocery`) is active without a single POI spotlight,
 *   the active layer's pins + selected condo shine at 100%, while non-selected condos stay softly in the background.
 */
export function getCondoEmphasis(params: {
  condoId: string;
  selectedCondoId: string | null;
  focusLayer: MapFocusLayer;
  spotlightPoiId: string | null;
  isTop3: boolean;
}): MarkerVisualEmphasis {
  const { condoId, selectedCondoId, focusLayer, spotlightPoiId, isTop3 } = params;
  const isSelected = condoId === selectedCondoId;

  if (spotlightPoiId) {
    if (isSelected) {
      return { opacity: 0.9, scale: 1.0, isSpotlight: false, zIndex: 35 };
    }
    return { opacity: 0.18, scale: 0.85, isSpotlight: false, zIndex: 4 };
  }

  if (focusLayer === 'overview') {
    if (isSelected) {
      return { opacity: 1, scale: 1.12, isSpotlight: true, zIndex: 50 };
    }
    return {
      opacity: isTop3 ? 0.96 : 0.78,
      scale: 1,
      isSpotlight: false,
      zIndex: isTop3 ? 25 : 12,
    };
  }

  // In Commute / Dining / Grocery layers, keep selected condo anchored and dim other condos into background
  if (isSelected) {
    return { opacity: 1, scale: 1.1, isSpotlight: true, zIndex: 45 };
  }
  return { opacity: 0.22, scale: 0.86, isSpotlight: false, zIndex: 5 };
}

export function getPoiEmphasis(params: {
  poiId: string;
  spotlightPoiId: string | null;
  isMichelin: boolean;
}): MarkerVisualEmphasis {
  const { poiId, spotlightPoiId, isMichelin } = params;
  if (!spotlightPoiId) {
    return {
      opacity: 1,
      scale: isMichelin ? 1.08 : 1,
      isSpotlight: false,
      zIndex: isMichelin ? 38 : 30,
    };
  }
  if (poiId === spotlightPoiId) {
    return { opacity: 1, scale: 1.28, isSpotlight: true, zIndex: 95 };
  }
  return { opacity: 0.34, scale: 0.84, isSpotlight: false, zIndex: 10 };
}
