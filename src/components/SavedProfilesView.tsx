import React from 'react';
import { Trash2 } from 'lucide-react';
import {
  CULTURAL_CIRCLES,
  FACTOR_META,
  PERSONA_PRESETS,
  TORONTO_NEIGHBORHOODS,
} from '../data/torontoNeighborhoods';
import type { SavedProfile, ScoredNeighborhood, ShortlistEntry } from '../types/housing';
import { formatCurrencyCad } from '../utils/scoring';
import { ScoreDots } from './ScoreDots';

interface SavedProfilesViewProps {
  profiles: SavedProfile[];
  shortlist: ShortlistEntry[];
  scoredNeighborhoods: ScoredNeighborhood[];
  onLoadProfile: (profile: SavedProfile) => void;
  onDeleteProfile: (id: string) => void;
  onInspectNeighborhood: (id: string) => void;
  onRemoveShortlist: (id: string) => void;
  onOpenSaveModal: () => void;
}

const FACTOR_LABEL_MAP = Object.fromEntries(FACTOR_META.map((f) => [f.key, f.shortLabel]));
const PERSONA_LABEL_MAP = Object.fromEntries(PERSONA_PRESETS.map((p) => [p.id, p.label]));
const CULTURAL_LABEL_MAP = Object.fromEntries(CULTURAL_CIRCLES.map((c) => [c.id, c.label]));
const NEIGHBORHOOD_MAP = new Map(TORONTO_NEIGHBORHOODS.map((n) => [n.id, n]));

export const SavedProfilesView: React.FC<SavedProfilesViewProps> = ({
  profiles,
  shortlist,
  scoredNeighborhoods,
  onLoadProfile,
  onDeleteProfile,
  onInspectNeighborhood,
  onRemoveShortlist,
  onOpenSaveModal,
}) => {
  const scoreMap = new Map(scoredNeighborhoods.map((s) => [s.neighborhood.id, s]));

  return (
    <div className="space-y-8">
      {/* Saved Weight & Comparison Profiles */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Saved Weight Profiles &amp; Comparisons
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Reload custom factor weights, cultural circle anchors, and pinned comparisons anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSaveModal}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#C83228] hover:bg-[#AE2920] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Save Current Setup
          </button>
        </div>

        {profiles.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl px-6 py-10 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-900">No saved weight profiles yet</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Tune your transit, parks, noise, and cultural-circle sliders in the Explorer or build a comparison, then save it here for quick switching.
            </p>
            <button
              type="button"
              onClick={onOpenSaveModal}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              Save Current Weights
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {profiles.map((profile) => {
              const topWeighted = Object.entries(profile.weights)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 3)
                .map(([key, val]) => `${FACTOR_LABEL_MAP[key] ?? key} ${val}`)
                .join(' · ');

              const personaLabel =
                profile.personaId === 'custom'
                  ? 'Custom Weights'
                  : PERSONA_LABEL_MAP[profile.personaId] ?? profile.personaId;

              const comparedNames = (profile.compareIds ?? [])
                .map((id) => NEIGHBORHOOD_MAP.get(id)?.name)
                .filter(Boolean);

              return (
                <article
                  key={profile.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="font-display text-base font-bold text-slate-900">
                        {profile.name}
                      </h2>
                      <span className="text-xs text-slate-400 font-mono tabular-nums whitespace-nowrap shrink-0">
                        {new Date(profile.createdAt).toLocaleDateString('en-CA', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>

                    <div className="text-xs text-slate-500">
                      {personaLabel} · {profile.housingMode === 'rent' ? 'Renting' : 'Buying'} ·{' '}
                      {formatCurrencyCad(profile.maxBudget, profile.housingMode)} cap
                    </div>

                    <div className="text-xs text-slate-700 pt-1">
                      <span className="font-medium text-slate-500">Top priorities:</span>{' '}
                      <span className="font-mono tabular-nums">{topWeighted}</span>
                    </div>

                    {profile.culturalCircles.length > 0 && (
                      <div className="text-xs text-slate-600">
                        <span className="font-medium text-slate-500">Cultural circles:</span>{' '}
                        {profile.culturalCircles
                          .map((id) => CULTURAL_LABEL_MAP[id] ?? id)
                          .join(', ')}
                      </div>
                    )}

                    {comparedNames.length > 0 && (
                      <div className="text-xs text-slate-600">
                        <span className="font-medium text-slate-500">Saved comparison:</span>{' '}
                        {comparedNames.join(' vs. ')}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => onLoadProfile(profile)}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Load Profile
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteProfile(profile.id)}
                      aria-label={`Delete saved profile ${profile.name}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-rose-700 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Shortlisted Neighborhoods */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Shortlisted Neighbourhoods
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Bookmarked Toronto corridors with your personal viewing and lifestyle notes.
          </p>
        </div>

        {shortlist.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl px-6 py-8 text-center">
            <p className="text-sm font-medium text-slate-900">No shortlisted neighbourhoods yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Click the bookmark button on any neighbourhood in the Explorer to track favourites and add field notes.
            </p>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {shortlist.map((entry) => {
              const neighborhood = NEIGHBORHOOD_MAP.get(entry.neighborhoodId);
              if (!neighborhood) return null;
              const liveScored = scoreMap.get(entry.neighborhoodId);

              return (
                <div
                  key={entry.neighborhoodId}
                  className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="font-semibold text-sm text-slate-900">
                        {neighborhood.name}
                      </span>
                      <span className="text-xs text-slate-400">·</span>
                      <span className="text-xs text-slate-500">{neighborhood.districtTag}</span>
                    </div>
                    {entry.note ? (
                      <p className="text-xs text-slate-700">{entry.note}</p>
                    ) : (
                      <p className="text-xs text-slate-400">No personal note added yet.</p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {liveScored && (
                      <ScoreDots
                        score={liveScored.totalScore}
                        maxDots={5}
                        tone="accent"
                        size="sm"
                        label={`${neighborhood.name} fit`}
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => onInspectNeighborhood(neighborhood.id)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-800 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                    >
                      Inspect
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveShortlist(neighborhood.id)}
                      aria-label={`Remove ${neighborhood.name} from shortlist`}
                      className="text-xs text-slate-500 hover:text-rose-700 px-1.5 py-1 transition-colors cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
