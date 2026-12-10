import React, { useEffect, useState } from 'react';
import { Bookmark, Check, ExternalLink, Navigation, Plus } from 'lucide-react';
import { CULTURAL_CIRCLES, FACTOR_META, MAP_LANDMARKS } from '../data/torontoNeighborhoods';
import type {
  CommuteAnchorId,
  CulturalCircleId,
  FactorWeights,
  HousingMode,
  ScoredNeighborhood,
} from '../types/housing';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsPlaceUrl,
  formatCurrencyCad,
} from '../utils/scoring';
import { ScoreDots } from './ScoreDots';

interface NeighborhoodInspectorProps {
  scored: ScoredNeighborhood | null;
  weights: FactorWeights;
  selectedCircles: CulturalCircleId[];
  housingMode: HousingMode;
  commuteAnchor: CommuteAnchorId;
  isCompared: boolean;
  compareFull: boolean;
  isShortlisted: boolean;
  existingNote: string;
  onToggleCompare: (id: string) => void;
  onToggleShortlist: (id: string) => void;
  onSaveNote: (id: string, note: string) => void;
}

export const NeighborhoodInspector: React.FC<NeighborhoodInspectorProps> = ({
  scored,
  weights,
  selectedCircles,
  housingMode,
  commuteAnchor,
  isCompared,
  compareFull,
  isShortlisted,
  existingNote,
  onToggleCompare,
  onToggleShortlist,
  onSaveNote,
}) => {
  const [noteDraft, setNoteDraft] = useState(existingNote);
  const [savedFeedback, setSavedFeedback] = useState(false);

  useEffect(() => {
    setNoteDraft(existingNote);
    setSavedFeedback(false);
  }, [scored?.neighborhood.id, existingNote]);

  if (!scored) {
    return (
      <section className="bg-white border border-slate-200 rounded-xl p-6 text-center">
        <p className="text-sm text-slate-600">
          Select a condo or neighbourhood on the map or list to inspect its visual profile.
        </p>
      </section>
    );
  }

  const { neighborhood, rank, totalScore, effectiveFactors } = scored;
  const lifestyleFactors = FACTOR_META.filter((f) => f.group === 'lifestyle');
  const assetFactors = FACTOR_META.filter((f) => f.group === 'asset');
  const activeAnchorMeta = MAP_LANDMARKS.find((l) => l.id === commuteAnchor) ?? MAP_LANDMARKS[2];

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveNote(neighborhood.id, noteDraft.trim());
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 1800);
  };

  return (
    <section
      aria-label={`Detailed breakdown for ${neighborhood.name}`}
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6"
    >
      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-slate-500">
            <span className="font-mono tabular-nums font-semibold text-[#C83228]">
              Rank #{rank}
            </span>
            <span aria-hidden="true">·</span>
            <span>{neighborhood.districtTag}</span>
            <span aria-hidden="true">·</span>
            <span>{neighborhood.address}</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            {neighborhood.name}
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">{neighborhood.description}</p>
        </div>

        <div className="flex flex-wrap lg:flex-col lg:items-end justify-between gap-3 shrink-0">
          <div className="flex flex-col lg:items-end gap-1">
            <span className="text-[11px] font-medium text-slate-500">Overall Lifestyle Fit</span>
            <ScoreDots
              score={totalScore}
              maxDots={10}
              tone="accent"
              size="md"
              label={`${neighborhood.name} overall fit`}
            />
          </div>

          <div className="flex items-center flex-wrap gap-2">
            <a
              href={buildGoogleMapsPlaceUrl(neighborhood)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#C83228]" aria-hidden="true" />
              Google Maps
            </a>

            <a
              href={buildGoogleMapsDirectionsUrl(
                neighborhood,
                activeAnchorMeta.lat,
                activeAnchorMeta.lng
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
              Route to {activeAnchorMeta.shortLabel}
            </a>

            <button
              type="button"
              onClick={() => onToggleCompare(neighborhood.id)}
              disabled={compareFull && !isCompared}
              aria-pressed={isCompared}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                isCompared
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {isCompared ? (
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {isCompared ? 'In Comparison' : 'Compare'}
            </button>

            <button
              type="button"
              onClick={() => onToggleShortlist(neighborhood.id)}
              aria-pressed={isShortlisted}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isShortlisted
                  ? 'bg-[#C83228]/10 text-[#991B1B] border-[#C83228]/35'
                  : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Bookmark
                className="w-3.5 h-3.5"
                fill={isShortlisted ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
              {isShortlisted ? 'Shortlisted' : 'Shortlist'}
            </button>
          </div>
        </div>
      </div>

      {/* Pricing, Yield & Commute Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-slate-100">
        <div>
          <div className="text-xs text-slate-500">
            {housingMode === 'rent' ? 'Avg 1BR Rent' : 'Median Purchase'}
          </div>
          <div className="font-mono tabular-nums text-base font-semibold text-slate-900 mt-0.5">
            {formatCurrencyCad(
              housingMode === 'rent' ? neighborhood.avgRent1Br : neighborhood.avgBuyPrice,
              housingMode
            )}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
            {housingMode === 'rent'
              ? `2BR ${formatCurrencyCad(neighborhood.avgRent2Br, 'rent')}`
              : `Est. Gross Yield ${neighborhood.estGrossYieldPct.toFixed(1)}%`}
          </div>
        </div>

        <div className={commuteAnchor === 'uoft' ? 'text-slate-900' : ''}>
          <div className="text-xs text-slate-500">
            UofT St. George{commuteAnchor === 'uoft' ? ' · Active' : ''}
          </div>
          <div
            className={`font-mono tabular-nums text-base font-semibold mt-0.5 ${
              commuteAnchor === 'uoft' ? 'text-[#C83228]' : 'text-slate-900'
            }`}
          >
            {neighborhood.commuteTimes.uoftWalkMin} min
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">walk / direct TTC</div>
        </div>

        <div className={commuteAnchor === 'tmu' ? 'text-slate-900' : ''}>
          <div className="text-xs text-slate-500">
            TMU Campus{commuteAnchor === 'tmu' ? ' · Active' : ''}
          </div>
          <div
            className={`font-mono tabular-nums text-base font-semibold mt-0.5 ${
              commuteAnchor === 'tmu' ? 'text-[#C83228]' : 'text-slate-900'
            }`}
          >
            {neighborhood.commuteTimes.tmuWalkMin} min
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">walk / direct TTC</div>
        </div>

        <div className={commuteAnchor === 'financial' ? 'text-slate-900' : ''}>
          <div className="text-xs text-slate-500">
            Financial District{commuteAnchor === 'financial' ? ' · Active' : ''}
          </div>
          <div
            className={`font-mono tabular-nums text-base font-semibold mt-0.5 ${
              commuteAnchor === 'financial' ? 'text-[#C83228]' : 'text-slate-900'
            }`}
          >
            {neighborhood.commuteTimes.financialMin} min
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">PATH / subway / walk</div>
        </div>
      </div>

      {/* Building, Design & Landlord Brief */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 bg-slate-50/80 border border-slate-200/70 rounded-xl p-4 text-xs">
        <div className="space-y-1">
          <div className="font-semibold text-slate-900">Developer &amp; Design Signature</div>
          <div className="font-medium text-slate-800">{neighborhood.developer}</div>
          <p className="text-slate-600 leading-relaxed">{neighborhood.designSignature}</p>
        </div>

        <div className="space-y-1">
          <div className="font-semibold text-slate-900">Property Management</div>
          <p className="text-slate-600 leading-relaxed">{neighborhood.propertyManagement}</p>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-900">Agent &amp; Landlord Outlook</span>
            <span className="font-mono tabular-nums text-[11px] font-semibold text-[#C83228]">
              {neighborhood.estGrossYieldPct.toFixed(1)}% gross yield
            </span>
          </div>
          <p className="text-slate-600 leading-relaxed">{neighborhood.agentReputationNote}</p>
        </div>
      </div>

      {/* Visual Dot-Scale Profile (Lifestyle + Building & Landlord) */}
      <div className="space-y-5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Visual Dot-Scale Profile
          </h3>
          <span className="text-xs text-slate-500">
            10-dot scale · Red highlights your top-weighted priorities
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
          {lifestyleFactors.map((factor) => {
            const score = effectiveFactors[factor.key];
            const weight = weights[factor.key];
            const isHighPriority = weight >= 80;

            return (
              <div
                key={factor.key}
                className="flex items-center justify-between gap-3 py-1 border-b border-slate-100/80"
              >
                <span className="text-xs font-medium text-slate-800 truncate">
                  {factor.label}
                  {factor.key === 'cultural' && selectedCircles.length > 0 && (
                    <span className="text-slate-400 font-normal">
                      {' '}
                      ({selectedCircles.length} pinned)
                    </span>
                  )}
                </span>
                <ScoreDots
                  score={score}
                  maxDots={10}
                  tone={isHighPriority ? 'accent' : 'ink'}
                  size="md"
                  label={factor.label}
                />
              </div>
            );
          })}
        </div>

        {/* Building & Landlord Asset Factors */}
        <div className="pt-2 space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <h4 className="text-xs font-semibold text-slate-900">
              Building &amp; Landlord Quality
            </h4>
            {housingMode === 'buy' && (
              <span className="text-[11px] font-semibold text-[#C83228]">
                1.35× weighted in Buy / Landlord mode
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5">
            {assetFactors.map((factor) => {
              const score = effectiveFactors[factor.key];
              const isBoosted = housingMode === 'buy' || weights[factor.key] >= 80;
              return (
                <div
                  key={factor.key}
                  className="flex items-center justify-between gap-3 py-1 border-b border-slate-100/80"
                >
                  <span className="text-xs font-medium text-slate-800 truncate">
                    {factor.label}
                  </span>
                  <ScoreDots
                    score={score}
                    maxDots={10}
                    tone={isBoosted ? 'accent' : 'ink'}
                    size="md"
                    label={factor.label}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Cultural Circles Proximity Row */}
      <div className="pt-2 border-t border-slate-100 space-y-2.5">
        <h3 className="font-display text-sm font-semibold text-slate-900">
          Cultural Circle Access
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {CULTURAL_CIRCLES.map((circle) => {
            const proximity = neighborhood.culturalProximity[circle.id];
            const pinned = selectedCircles.includes(circle.id);
            return (
              <div
                key={circle.id}
                className={`py-2.5 px-3 rounded-lg border space-y-1.5 ${
                  pinned ? 'border-[#C83228]/40 bg-[#C83228]/5' : 'border-slate-100 bg-slate-50/70'
                }`}
              >
                <div className="text-xs font-medium text-slate-700 truncate">{circle.label}</div>
                <ScoreDots
                  score={proximity}
                  maxDots={5}
                  tone={pinned ? 'accent' : 'ink'}
                  size="sm"
                  label={`${circle.label} proximity`}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Local Toronto Ground Truth Details */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-slate-100 text-xs">
        <div className="space-y-2">
          <h4 className="font-semibold text-slate-900">Transit &amp; Parks</h4>
          <p className="text-slate-600 leading-relaxed">
            <span className="font-medium text-slate-800">TTC:</span>{' '}
            {neighborhood.ttcLines.join(' · ')}
          </p>
          <p className="text-slate-600 leading-relaxed">
            <span className="font-medium text-slate-800">Parks:</span>{' '}
            {neighborhood.keyParks.join(' · ')}
          </p>
        </div>

        <div className="space-y-2">
          <h4 className="font-semibold text-slate-900">Groceries &amp; Dining</h4>
          <p className="text-slate-600 leading-relaxed">
            <span className="font-medium text-slate-800">Groceries:</span>{' '}
            {neighborhood.groceryAnchors.join(' · ')}
          </p>
          <p className="text-slate-600 leading-relaxed">
            <span className="font-medium text-slate-800">Dining:</span>{' '}
            {neighborhood.diningHighlights.join(' · ')}
          </p>
        </div>

        <div className="space-y-2">
          <h4 className="font-semibold text-slate-900">Social &amp; Cultural Fabric</h4>
          <p className="text-slate-600 leading-relaxed">{neighborhood.socialVibe}</p>
          <p className="text-slate-500 leading-relaxed">{neighborhood.culturalNotes}</p>
        </div>
      </div>

      {/* Personal Field Note (persists to shortlist + Supabase) */}
      <form
        onSubmit={handleNoteSubmit}
        className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-end gap-3"
      >
        <div className="flex-1 space-y-1">
          <label
            htmlFor="neighborhood-note"
            className="block text-xs font-semibold text-slate-800"
          >
            Personal Housing Note for {neighborhood.shortMapName}
          </label>
          <input
            id="neighborhood-note"
            type="text"
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder="e.g., Check elevator wait times, condo reserve fund, or south-facing noise..."
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-slate-400 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {savedFeedback ? 'Note Saved' : isShortlisted ? 'Update Note' : 'Save & Shortlist'}
        </button>
      </form>
    </section>
  );
};
