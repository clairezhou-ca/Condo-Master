import type {
  CommuteAnchorId,
  CulturalCircleId,
  FactorKey,
  FactorWeights,
  HousingMode,
  HousingStyle,
  Neighborhood,
  PersonaId,
  ScoredNeighborhood,
  TransferComparisonRow,
} from '../types/housing';
import { PERSONA_PRESETS } from '../data/torontoNeighborhoods';

export const ALL_FACTOR_KEYS: FactorKey[] = [
  'transit',
  'parks',
  'quietness',
  'walkability',
  'groceries',
  'dining',
  'social',
  'cultural',
  'management',
  'satisfaction',
];

export function scoreToDotCount(score: number, maxDots = 10): number {
  if (!Number.isFinite(score)) return 0;
  const clamped = Math.min(100, Math.max(0, score));
  return Math.round((clamped / 100) * maxDots);
}

export function computeEffectiveCulturalScore(
  neighborhood: Neighborhood,
  selectedCircles: CulturalCircleId[]
): number {
  if (selectedCircles.length === 0) {
    return neighborhood.factors.cultural;
  }

  const sumProximity = selectedCircles.reduce(
    (sum, circleId) => sum + (neighborhood.culturalProximity[circleId] ?? neighborhood.factors.cultural),
    0
  );
  const avgSelectedProximity = sumProximity / selectedCircles.length;

  return Math.round(avgSelectedProximity * 0.75 + neighborhood.factors.cultural * 0.25);
}

export function computeWeightedFactorScore(
  effectiveFactors: Record<FactorKey, number>,
  weights: FactorWeights,
  housingMode: HousingMode = 'rent'
): number {
  let weightedSum = 0;
  let totalWeight = 0;

  for (const key of ALL_FACTOR_KEYS) {
    let w = Math.max(0, weights[key] ?? 0);
    // In Buy / Landlord mode, builder/property management & resident satisfaction carry 1.35x multiplier
    if (housingMode === 'buy' && (key === 'management' || key === 'satisfaction')) {
      w = w * 1.35;
    }
    weightedSum += effectiveFactors[key] * w;
    totalWeight += w;
  }

  if (totalWeight === 0) {
    const equalSum = ALL_FACTOR_KEYS.reduce((acc, k) => acc + effectiveFactors[k], 0);
    return Math.round((equalSum / ALL_FACTOR_KEYS.length) * 10) / 10;
  }

  return Math.round((weightedSum / totalWeight) * 10) / 10;
}

export function scoreNeighborhoods(
  neighborhoods: Neighborhood[],
  options: {
    weights: FactorWeights;
    personaId: PersonaId;
    selectedCircles: CulturalCircleId[];
    housingMode?: HousingMode;
    housingStyle?: HousingStyle;
    maxBudget?: number;
    searchQuery?: string;
  }
): ScoredNeighborhood[] {
  const {
    weights,
    personaId,
    selectedCircles,
    housingMode = 'rent',
    housingStyle = 'all',
    maxBudget,
    searchQuery = '',
  } = options;

  const query = searchQuery.trim().toLowerCase();

  const filtered = neighborhoods.filter((n) => {
    if (housingStyle !== 'all' && n.housingStyle !== housingStyle) {
      return false;
    }

    if (typeof maxBudget === 'number' && maxBudget > 0) {
      const price = housingMode === 'rent' ? n.avgRent1Br : n.avgBuyPrice;
      if (price > maxBudget) {
        return false;
      }
    }

    if (query.length > 0) {
      const haystack = [
        n.name,
        n.address,
        n.districtTag,
        n.tagline,
        n.developer,
        n.designSignature,
        n.housingArchetype,
        ...n.ttcLines,
        ...n.keyParks,
        ...n.groceryAnchors,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }

    return true;
  });

  const scored = filtered.map((neighborhood) => {
    const effectiveCultural = computeEffectiveCulturalScore(neighborhood, selectedCircles);
    const effectiveFactors: Record<FactorKey, number> = {
      ...neighborhood.factors,
      cultural: effectiveCultural,
    };

    const factorScore = computeWeightedFactorScore(effectiveFactors, weights, housingMode);
    const identityFit = personaId === 'custom' ? null : neighborhood.personaAffinity[personaId];

    const rawTotal =
      identityFit === null ? factorScore : factorScore * 0.75 + identityFit * 0.25;
    const totalScore = Math.round(Math.min(100, Math.max(0, rawTotal)) * 10) / 10;

    const sortedFactors = [...ALL_FACTOR_KEYS].sort(
      (a, b) => effectiveFactors[b] - effectiveFactors[a]
    );

    return {
      neighborhood,
      rank: 0,
      totalScore,
      factorScore,
      identityFit,
      effectiveFactors,
      topStrengths: sortedFactors.slice(0, 2),
      tradeoffs: sortedFactors.slice(-1),
    };
  });

  scored.sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.factorScore !== a.factorScore) return b.factorScore - a.factorScore;
    return a.neighborhood.name.localeCompare(b.neighborhood.name);
  });

  return scored.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));
}

export function computeLifeStageTransfer(
  neighborhoods: Neighborhood[],
  originPersonaId: Exclude<PersonaId, 'custom'>,
  destinationPersonaId: Exclude<PersonaId, 'custom'>
): TransferComparisonRow[] {
  const originPreset = PERSONA_PRESETS.find((p) => p.id === originPersonaId);
  const destPreset = PERSONA_PRESETS.find((p) => p.id === destinationPersonaId);

  if (!originPreset || !destPreset) {
    return [];
  }

  const originScored = scoreNeighborhoods(neighborhoods, {
    weights: originPreset.weights,
    personaId: originPersonaId,
    selectedCircles: originPreset.defaultCulturalCircles,
  });

  const destScored = scoreNeighborhoods(neighborhoods, {
    weights: destPreset.weights,
    personaId: destinationPersonaId,
    selectedCircles: destPreset.defaultCulturalCircles,
  });

  const originMap = new Map(originScored.map((s) => [s.neighborhood.id, s]));
  const destMap = new Map(destScored.map((s) => [s.neighborhood.id, s]));

  const rows: TransferComparisonRow[] = neighborhoods.map((neighborhood) => {
    const o = originMap.get(neighborhood.id)!;
    const d = destMap.get(neighborhood.id)!;
    const scoreDelta = Math.round((d.totalScore - o.totalScore) * 10) / 10;
    const rankDelta = o.rank - d.rank;

    let signal: TransferComparisonRow['signal'] = 'steady';
    if (scoreDelta >= 2.5 || rankDelta >= 2) {
      signal = 'rising';
    } else if (scoreDelta <= -2.5 || rankDelta <= -2) {
      signal = 'shifting-away';
    }

    return {
      neighborhood,
      originScore: o.totalScore,
      originRank: o.rank,
      destinationScore: d.totalScore,
      destinationRank: d.rank,
      scoreDelta,
      rankDelta,
      signal,
    };
  });

  rows.sort((a, b) => {
    if (b.scoreDelta !== a.scoreDelta) return b.scoreDelta - a.scoreDelta;
    return a.destinationRank - b.destinationRank;
  });

  return rows;
}

export function getCommuteMinutes(
  neighborhood: Neighborhood,
  anchor: CommuteAnchorId
): number {
  if (anchor === 'uoft') return neighborhood.commuteTimes.uoftWalkMin;
  if (anchor === 'tmu') return neighborhood.commuteTimes.tmuWalkMin;
  return neighborhood.commuteTimes.financialMin;
}

export function buildGoogleMapsPlaceUrl(neighborhood: Neighborhood): string {
  const query = encodeURIComponent(`${neighborhood.name}, ${neighborhood.address}`);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

export function buildGoogleMapsDirectionsUrl(
  neighborhood: Neighborhood,
  destinationLat: number,
  destinationLng: number
): string {
  return `https://www.google.com/maps/dir/?api=1&origin=${neighborhood.lat},${neighborhood.lng}&destination=${destinationLat},${destinationLng}&travelmode=transit`;
}

export function formatCurrencyCad(amount: number, mode: HousingMode): string {
  if (mode === 'rent') {
    return `$${amount.toLocaleString('en-CA')}/mo`;
  }
  if (amount >= 1_000_000) {
    return `$${(amount / 1_000_000).toFixed(2)}M`;
  }
  return `$${Math.round(amount / 1000)}K`;
}
