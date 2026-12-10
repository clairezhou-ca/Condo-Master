import React from 'react';
import { X } from 'lucide-react';
import { FACTOR_META, TORONTO_NEIGHBORHOODS } from '../data/torontoNeighborhoods';
import type { FactorKey, HousingMode, ScoredNeighborhood } from '../types/housing';
import { ALL_FACTOR_KEYS, formatCurrencyCad } from '../utils/scoring';
import { ScoreDots } from './ScoreDots';

interface CompareViewProps {
  compareIds: string[];
  allScored: ScoredNeighborhood[];
  housingMode: HousingMode;
  onToggleCompare: (id: string) => void;
  onLoadQuickCompare: (ids: string[]) => void;
  onSaveComparison: () => void;
}

const SERIES_COLORS = ['#C83228', '#0F172A', '#0F766E'];

export const CompareView: React.FC<CompareViewProps> = ({
  compareIds,
  allScored,
  housingMode,
  onToggleCompare,
  onLoadQuickCompare,
  onSaveComparison,
}) => {
  const scoredById = new Map(allScored.map((s) => [s.neighborhood.id, s]));
  const selectedItems = compareIds
    .map((id) => scoredById.get(id))
    .filter((item): item is ScoredNeighborhood => Boolean(item));

  // 10-Axis Radar SVG geometry
  const cx = 175;
  const cy = 168;
  const maxR = 108;
  const angleStep = (Math.PI * 2) / ALL_FACTOR_KEYS.length;

  const getPoint = (index: number, value: number) => {
    const angle = -Math.PI / 2 + index * angleStep;
    const r = (value / 100) * maxR;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  return (
    <div className="space-y-6">
      {/* Header & Selector Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Side-by-Side Condo &amp; Neighbourhood Comparison
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Compare up to 3 Downtown Toronto buildings or communities visually using dot scales across lifestyle, management, and landlord factors.
            </p>
          </div>

          {selectedItems.length >= 2 && (
            <button
              type="button"
              onClick={onSaveComparison}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Save Comparison &amp; Weights
            </button>
          )}
        </div>

        {/* Interactive building / neighborhood toggle picker */}
        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-500">
            Select up to 3 buildings or corridors ({compareIds.length}/3 selected):
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TORONTO_NEIGHBORHOODS.map((n) => {
              const active = compareIds.includes(n.id);
              const disabled = compareIds.length >= 3 && !active;
              return (
                <button
                  key={n.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onToggleCompare(n.id)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span>{n.shortMapName}</span>
                  {active && <X className="w-3 h-3" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {selectedItems.length < 2 ? (
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-12 text-center space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Choose at least two condos or neighbourhoods to compare
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Pick options above or launch one of these classic Downtown Toronto comparisons:
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => onLoadQuickCompare(['3-gloucester', '55-charles', '7-grenville'])}
              className="px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Yonge Icons: 3 Gloucester vs. 55 Charles vs. 7 Grenville
            </button>
            <button
              type="button"
              onClick={() => onLoadQuickCompare(['the-well', 'cityplace', '400-king'])}
              className="px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              King W &amp; Waterfront: The Well vs. CityPlace vs. 400 King
            </button>
            <button
              type="button"
              onClick={() =>
                onLoadQuickCompare(['the-annex', 'leslieville', 'greektown-riverdale'])
              }
              className="px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Character Homes: The Annex vs. Leslieville vs. Greektown
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: 10-Axis Radar Chart */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              10-Factor Shape Overlay
            </h2>

            <svg
              viewBox="0 0 350 336"
              className="w-full max-w-[350px] mx-auto block"
              role="img"
              aria-label="Radar chart comparing selected Toronto condos and neighbourhoods across 10 lifestyle and building factors"
            >
              {/* Concentric rings */}
              {[25, 50, 75, 100].map((level) => {
                const pts = ALL_FACTOR_KEYS.map((_, i) => {
                  const p = getPoint(i, level);
                  return `${p.x},${p.y}`;
                }).join(' ');
                return (
                  <polygon
                    key={level}
                    points={pts}
                    fill="none"
                    stroke="#E2E8F0"
                    strokeWidth="1"
                  />
                );
              })}

              {/* Radial axes & labels */}
              {FACTOR_META.map((factor, i) => {
                const edge = getPoint(i, 100);
                const labelPt = getPoint(i, 124);
                return (
                  <g key={factor.key}>
                    <line
                      x1={cx}
                      y1={cy}
                      x2={edge.x}
                      y2={edge.y}
                      stroke="#E2E8F0"
                      strokeWidth="1"
                    />
                    <text
                      x={labelPt.x}
                      y={labelPt.y}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#475569"
                      fontSize="10"
                      fontWeight="600"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {factor.shortLabel}
                    </text>
                  </g>
                );
              })}

              {/* Selected neighborhood polygons */}
              {selectedItems.map((item, idx) => {
                const color = SERIES_COLORS[idx % SERIES_COLORS.length];
                const pts = ALL_FACTOR_KEYS.map((key, i) => {
                  const p = getPoint(i, item.effectiveFactors[key]);
                  return `${p.x},${p.y}`;
                }).join(' ');
                return (
                  <polygon
                    key={item.neighborhood.id}
                    points={pts}
                    fill={color}
                    fillOpacity="0.11"
                    stroke={color}
                    strokeWidth="2.2"
                  />
                );
              })}
            </svg>

            {/* Legend */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              {selectedItems.map((item, idx) => (
                <div
                  key={item.neighborhood.id}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3 h-3 rounded-xs shrink-0"
                      style={{ backgroundColor: SERIES_COLORS[idx % SERIES_COLORS.length] }}
                      aria-hidden="true"
                    />
                    <span className="font-semibold text-slate-900 truncate">
                      {item.neighborhood.shortMapName}
                    </span>
                  </div>
                  <ScoreDots
                    score={item.totalScore}
                    maxDots={5}
                    tone={idx === 0 ? 'accent' : 'ink'}
                    size="sm"
                    label={`${item.neighborhood.shortMapName} fit`}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Right: Structured Dot-Scale & Landlord Matrix */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70">
                    <th className="py-3 px-4 text-xs font-semibold text-slate-600">Metric</th>
                    {selectedItems.map((item, idx) => (
                      <th
                        key={item.neighborhood.id}
                        className="py-3 px-4 text-xs font-semibold text-slate-900 text-right whitespace-nowrap"
                      >
                        <span
                          className="inline-block w-2 h-2 rounded-xs mr-1.5 align-middle"
                          style={{ backgroundColor: SERIES_COLORS[idx % SERIES_COLORS.length] }}
                          aria-hidden="true"
                        />
                        {item.neighborhood.shortMapName}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  <tr className="bg-slate-50/40">
                    <td className="py-2.5 px-4 font-semibold text-slate-900">Overall Fit Scale</td>
                    {selectedItems.map((item) => {
                      const best = Math.max(...selectedItems.map((i) => i.totalScore));
                      const isBest = item.totalScore === best;
                      return (
                        <td key={item.neighborhood.id} className="py-2.5 px-4 text-right">
                          <div className="inline-flex justify-end">
                            <ScoreDots
                              score={item.totalScore}
                              maxDots={5}
                              tone={isBest ? 'accent' : 'ink'}
                              size="md"
                              label={`${item.neighborhood.shortMapName} overall fit`}
                            />
                          </div>
                        </td>
                      );
                    })}
                  </tr>

                  <tr>
                    <td className="py-2.5 px-4 text-slate-600">
                      {housingMode === 'rent' ? 'Avg 1BR Rent' : 'Median Buy Price'}
                    </td>
                    {selectedItems.map((item) => (
                      <td
                        key={item.neighborhood.id}
                        className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-800 whitespace-nowrap"
                      >
                        {formatCurrencyCad(
                          housingMode === 'rent'
                            ? item.neighborhood.avgRent1Br
                            : item.neighborhood.avgBuyPrice,
                          housingMode
                        )}
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="py-2.5 px-4 text-slate-600">Developer / Builder</td>
                    {selectedItems.map((item) => (
                      <td
                        key={item.neighborhood.id}
                        className="py-2.5 px-4 text-right text-slate-700 font-medium"
                      >
                        {item.neighborhood.developer}
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="py-2.5 px-4 text-slate-600">Est. Gross Yield</td>
                    {selectedItems.map((item) => (
                      <td
                        key={item.neighborhood.id}
                        className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700"
                      >
                        {item.neighborhood.estGrossYieldPct.toFixed(1)}%
                      </td>
                    ))}
                  </tr>

                  {FACTOR_META.map((factor) => {
                    const key: FactorKey = factor.key;
                    const maxVal = Math.max(...selectedItems.map((i) => i.effectiveFactors[key]));
                    return (
                      <tr key={key}>
                        <td className="py-2.5 px-4 text-slate-700 font-medium whitespace-nowrap">
                          {factor.label}
                        </td>
                        {selectedItems.map((item) => {
                          const val = item.effectiveFactors[key];
                          const isTop = val === maxVal;
                          return (
                            <td key={item.neighborhood.id} className="py-2.5 px-4 text-right">
                              <div className="inline-flex justify-end">
                                <ScoreDots
                                  score={val}
                                  maxDots={5}
                                  tone={isTop ? 'accent' : 'muted'}
                                  size="sm"
                                  label={`${item.neighborhood.shortMapName} ${factor.label}`}
                                />
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}

                  <tr>
                    <td className="py-2.5 px-4 text-slate-600">Commute (UofT / TMU / Fin.)</td>
                    {selectedItems.map((item) => (
                      <td
                        key={item.neighborhood.id}
                        className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap"
                      >
                        {item.neighborhood.commuteTimes.uoftWalkMin}m /{' '}
                        {item.neighborhood.commuteTimes.tmuWalkMin}m /{' '}
                        {item.neighborhood.commuteTimes.financialMin}m
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
