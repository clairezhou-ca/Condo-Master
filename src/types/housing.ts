export type FactorKey =
  | 'transit'
  | 'parks'
  | 'quietness'
  | 'walkability'
  | 'groceries'
  | 'dining'
  | 'social'
  | 'cultural'
  | 'management'
  | 'satisfaction';

export type FactorGroup = 'lifestyle' | 'asset';

export type CulturalCircleId =
  | 'chinatown'
  | 'greektown'
  | 'little-italy'
  | 'kensington'
  | 'koreatown';

export type PersonaCategory = 'campus-work' | 'lifestyle' | 'roots-buyer';

export type PersonaId =
  | 'working-pro'
  | 'uoft-student'
  | 'tmu-student'
  | 'post-grad'
  | 'remote-creative'
  | 'hospital-med'
  | 'foodie-culture'
  | 'pet-active'
  | 'local-cbc'
  | 'young-family'
  | 'luxury-downsizer'
  | 'condo-landlord'
  | 'custom';

export type HousingMode = 'rent' | 'buy';
export type HousingStyle = 'all' | 'condo' | 'character' | 'mixed';
export type PropertyKind = 'condo-building' | 'community';
export type CommuteAnchorId = 'uoft' | 'tmu' | 'financial';

export type FactorWeights = Record<FactorKey, number>;

export interface FactorMeta {
  key: FactorKey;
  label: string;
  shortLabel: string;
  group: FactorGroup;
  description: string;
}

export interface CulturalCircleMeta {
  id: CulturalCircleId;
  label: string;
  corridor: string;
  lat: number;
  lng: number;
}

export interface PersonaPreset {
  id: Exclude<PersonaId, 'custom'>;
  category: PersonaCategory;
  label: string;
  shortLabel: string;
  summary: string;
  typicalCorridors: string;
  preferredStyle: HousingStyle;
  defaultHousingMode?: HousingMode;
  defaultCommuteAnchor: CommuteAnchorId;
  defaultCulturalCircles: CulturalCircleId[];
  weights: FactorWeights;
}

export interface Neighborhood {
  id: string;
  name: string;
  shortMapName: string;
  address: string;
  propertyKind: PropertyKind;
  districtTag: string;
  tagline: string;
  description: string;
  housingStyle: Exclude<HousingStyle, 'all'>;
  housingArchetype: string;
  developer: string;
  designSignature: string;
  propertyManagement: string;
  agentReputationNote: string;
  estGrossYieldPct: number;
  avgRent1Br: number;
  avgRent2Br: number;
  avgBuyPrice: number;
  lat: number;
  lng: number;
  ttcLines: string[];
  keyParks: string[];
  groceryAnchors: string[];
  diningHighlights: string[];
  socialVibe: string;
  culturalNotes: string;
  commuteTimes: {
    uoftWalkMin: number;
    tmuWalkMin: number;
    financialMin: number;
  };
  factors: Record<FactorKey, number>;
  culturalProximity: Record<CulturalCircleId, number>;
  personaAffinity: Record<Exclude<PersonaId, 'custom'>, number>;
}

export interface ScoredNeighborhood {
  neighborhood: Neighborhood;
  rank: number;
  totalScore: number;
  factorScore: number;
  identityFit: number | null;
  effectiveFactors: Record<FactorKey, number>;
  topStrengths: FactorKey[];
  tradeoffs: FactorKey[];
}

export interface TransferComparisonRow {
  neighborhood: Neighborhood;
  originScore: number;
  originRank: number;
  destinationScore: number;
  destinationRank: number;
  scoreDelta: number;
  rankDelta: number;
  signal: 'rising' | 'steady' | 'shifting-away';
}

export interface SavedProfile {
  id: string;
  name: string;
  personaId: PersonaId;
  housingMode: HousingMode;
  housingStyle: HousingStyle;
  maxBudget: number;
  weights: FactorWeights;
  culturalCircles: CulturalCircleId[];
  compareIds: string[];
  createdAt: string;
}

export interface ShortlistEntry {
  neighborhoodId: string;
  note: string;
  savedAt: string;
}
