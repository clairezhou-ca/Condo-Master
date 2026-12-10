import React from 'react';
import { Bookmark, Check, Plus, Search } from 'lucide-react';
import { FACTOR_META } from '../data/torontoNeighborhoods';
import type { HousingMode, ScoredNeighborhood } from '../types/housing';
import { formatCurrencyCad } from '../utils/scoring';
import { ScoreDots } from './ScoreDots';

interface NeighborhoodListProps {
  items: ScoredNeighborhood[];
  selectedId: string | null;
  compareIds: string[];
  shortlistIds: Set<string>;
  housingMode: HousingMode;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelect: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onToggleShortlist: (id: string) => void;
  onResetFilters: () => void;
}

const FACTOR_SHORT_MAP = Object.fromEntries(FACTOR_META.map((f) => [f.key, f.shortLabel]));

export const NeighborhoodList: React.FC<NeighborhoodListProps> = ({
  items,
  selectedId,
  compareIds,
  shortlistIds,
  housingMode,
  searchQuery,
  onSearchChange,
  onSelect,
  onToggleCompare,
  onToggleShortlist,
  onResetFilters,
}) => {
  return (
    <section
      aria-label="Ranked Downtown Toronto condos and neighbourhoods"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Ranked Condos &amp; Neighbourhoods
          </h2>
          <p className="text-xs text-slate-500">
            Showing{' '}
            <span className="font-mono tabular-nums font-medium text-slate-700">
              {items.length}
            </span>{' '}
            Downtown Toronto buildings &amp; communities by visual fit scale
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter condo, builder, street, TTC..."
            aria-label="Filter condos and neighbourhoods by name, builder, street, or TTC line"
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-slate-400 focus:outline-none"
          />
        </div>
      </div>

      {items.length === 0 ? (
        <div className="px-6 py-12 text-center space-y-3">
          <p className="text-sm font-medium text-slate-900">
            No buildings or neighbourhoods match your current filters
          </p>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try raising your budget ceiling, switching building archetype back to All Homes, or clearing your search term.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {items.map((item) => {
            const { neighborhood, rank, totalScore, topStrengths } = item;
            const isSelected = selectedId === neighborhood.id;
            const isCompared = compareIds.includes(neighborhood.id);
            const isShortlisted = shortlistIds.has(neighborhood.id);
            const compareFull = compareIds.length >= 3 && !isCompared;
            const price =
              housingMode === 'rent' ? neighborhood.avgRent1Br : neighborhood.avgBuyPrice;
            const fillPct = Math.max(15, Math.min(100, Math.round(totalScore)));

            return (
              <div
                key={neighborhood.id}
                className={`px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                  isSelected ? 'bg-slate-50/90' : 'hover:bg-slate-50/60'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelect(neighborhood.id)}
                  className="flex-1 min-w-0 text-left flex items-center gap-3.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83228] rounded"
                >
                  {/* Rank + Mini Vertical Bar-Fill Gauge matching map markers */}
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`font-mono tabular-nums text-xs font-semibold w-6 ${
                        rank <= 3 ? 'text-[#C83228]' : 'text-slate-400'
                      }`}
                    >
                      #{rank}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`relative block w-2.5 h-7 rounded-[2px] border bg-white overflow-hidden ${
                        rank <= 3 ? 'border-[#C83228]' : 'border-slate-300'
                      }`}
                    >
                      <span
                        className={`absolute bottom-0 left-0 right-0 ${
                          rank <= 3 ? 'bg-[#C83228]' : 'bg-slate-700'
                        }`}
                        style={{ height: `${fillPct}%` }}
                      />
                    </span>
                  </div>

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-slate-900 truncate">
                        {neighborhood.name}
                      </span>
                      <span className="text-xs text-slate-400">·</span>
                      <span className="text-xs text-slate-500 truncate">
                        {neighborhood.propertyKind === 'condo-building'
                          ? neighborhood.developer
                          : neighborhood.districtTag}
                      </span>
                    </div>

                    <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-slate-500">
                      <span className="font-mono tabular-nums text-slate-700 font-medium">
                        {formatCurrencyCad(price, housingMode)}
                      </span>
                      {housingMode === 'buy' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums text-slate-600">
                            {neighborhood.estGrossYieldPct.toFixed(1)}% yield
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>
                        Top: {topStrengths.map((k) => FACTOR_SHORT_MAP[k]).join(' & ')}
                      </span>
                      <span aria-hidden="true" className="hidden md:inline">
                        ·
                      </span>
                      <span className="hidden md:inline truncate">
                        {neighborhood.ttcLines[0]}
                      </span>
                    </div>
                  </div>
                </button>

                <div className="flex items-center justify-between sm:justify-end gap-3.5 shrink-0 pl-11 sm:pl-0">
                  <div className="flex flex-col items-start sm:items-end gap-0.5">
                    <ScoreDots
                      score={totalScore}
                      maxDots={5}
                      tone={rank <= 3 ? 'accent' : 'ink'}
                      size="md"
                      label={`${neighborhood.name} fit`}
                    />
                    <span className="text-[10.5px] text-slate-400 leading-none">fit scale</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleCompare(neighborhood.id)}
                      disabled={compareFull}
                      aria-label={
                        isCompared
                          ? `Remove ${neighborhood.name} from comparison`
                          : `Add ${neighborhood.name} to comparison`
                      }
                      aria-pressed={isCompared}
                      title={compareFull ? 'Compare up to 3 properties' : undefined}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        isCompared
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {isCompared ? (
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      Compare
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleShortlist(neighborhood.id)}
                      aria-label={
                        isShortlisted
                          ? `Remove ${neighborhood.name} from shortlist`
                          : `Shortlist ${neighborhood.name}`
                      }
                      aria-pressed={isShortlisted}
                      className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                        isShortlisted
                          ? 'bg-[#C83228]/10 text-[#C83228] border-[#C83228]/30'
                          : 'bg-white text-slate-500 border-slate-200 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <Bookmark
                        className="w-3.5 h-3.5"
                        fill={isShortlisted ? 'currentColor' : 'none'}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
