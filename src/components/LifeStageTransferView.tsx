import React from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Minus } from 'lucide-react';
import { PERSONA_PRESETS, TORONTO_NEIGHBORHOODS } from '../data/torontoNeighborhoods';
import type { PersonaId } from '../types/housing';
import { computeLifeStageTransfer } from '../utils/scoring';

interface LifeStageTransferViewProps {
  originPersona: Exclude<PersonaId, 'custom'>;
  destinationPersona: Exclude<PersonaId, 'custom'>;
  onOriginChange: (id: Exclude<PersonaId, 'custom'>) => void;
  onDestinationChange: (id: Exclude<PersonaId, 'custom'>) => void;
  onApplyDestinationInExplorer: (id: Exclude<PersonaId, 'custom'>) => void;
}

const CLASSIC_TRANSITIONS: Array<{
  label: string;
  from: Exclude<PersonaId, 'custom'>;
  to: Exclude<PersonaId, 'custom'>;
}> = [
  { label: 'UofT Student → Post-Grad Transfer', from: 'uoft-student', to: 'post-grad' },
  { label: 'TMU Student → Post-Grad Transfer', from: 'tmu-student', to: 'post-grad' },
  { label: 'Post-Grad → Remote / WFH', from: 'post-grad', to: 'remote-creative' },
  { label: 'UofT Student → Hospital / Med', from: 'uoft-student', to: 'hospital-med' },
  { label: 'Working Pro → Condo Landlord', from: 'working-pro', to: 'condo-landlord' },
  { label: 'Working Pro → Young Family', from: 'working-pro', to: 'young-family' },
];

export const LifeStageTransferView: React.FC<LifeStageTransferViewProps> = ({
  originPersona,
  destinationPersona,
  onOriginChange,
  onDestinationChange,
  onApplyDestinationInExplorer,
}) => {
  const rows = computeLifeStageTransfer(
    TORONTO_NEIGHBORHOODS,
    originPersona,
    destinationPersona
  );

  const originMeta = PERSONA_PRESETS.find((p) => p.id === originPersona)!;
  const destMeta = PERSONA_PRESETS.find((p) => p.id === destinationPersona)!;

  const topGainer = rows[0];
  const topDestination = [...rows].sort((a, b) => a.destinationRank - b.destinationRank)[0];
  const biggestDrop = [...rows].sort((a, b) => a.scoreDelta - b.scoreDelta)[0];

  return (
    <div className="space-y-6">
      {/* Header & Stage Selector */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Toronto Life-Stage Transfer Model
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              See how neighbourhood rankings shift as your life stage changes—such as graduating from UofT or TMU corridors toward Waterfront &amp; Financial District, or transitioning into heritage character neighbourhoods like The Annex and Leslieville.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onApplyDestinationInExplorer(destinationPersona)}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Explore {destMeta.shortLabel} Weights
          </button>
        </div>

        {/* Classic Toronto transition quick buttons */}
        <div className="flex flex-wrap gap-2">
          {CLASSIC_TRANSITIONS.map((item) => {
            const active = originPersona === item.from && destinationPersona === item.to;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  onOriginChange(item.from);
                  onDestinationChange(item.to);
                }}
                aria-pressed={active}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#C83228]/10 text-[#991B1B] border-[#C83228]/35'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Custom From -> To selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-end gap-3 pt-2 border-t border-slate-100">
          <div className="space-y-1">
            <label htmlFor="origin-stage" className="block text-xs font-semibold text-slate-700">
              Current Stage
            </label>
            <select
              id="origin-stage"
              value={originPersona}
              onChange={(e) => onOriginChange(e.target.value as Exclude<PersonaId, 'custom'>)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:border-slate-400 focus:outline-none"
            >
              {PERSONA_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-500">{originMeta.typicalCorridors}</p>
          </div>

          <div className="hidden sm:flex items-center justify-center pb-7 text-slate-400">
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="destination-stage"
              className="block text-xs font-semibold text-slate-700"
            >
              Next Life Stage
            </label>
            <select
              id="destination-stage"
              value={destinationPersona}
              onChange={(e) => onDestinationChange(e.target.value as Exclude<PersonaId, 'custom'>)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:border-slate-400 focus:outline-none"
            >
              {PERSONA_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-500">{destMeta.typicalCorridors}</p>
          </div>
        </div>
      </div>

      {/* Key Shift Metrics */}
      {topGainer && topDestination && biggestDrop && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
            <div className="text-xs font-medium text-slate-500">Biggest Upward Shift</div>
            <div className="font-display text-lg font-bold text-slate-900">
              {topGainer.neighborhood.name}
            </div>
            <div className="text-xs font-mono tabular-nums text-emerald-700 font-semibold">
              {topGainer.scoreDelta >= 0 ? `+${topGainer.scoreDelta.toFixed(1)}` : topGainer.scoreDelta.toFixed(1)} pts · Rank #{topGainer.originRank} → #{topGainer.destinationRank}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
            <div className="text-xs font-medium text-slate-500">
              #1 Match for {destMeta.shortLabel}
            </div>
            <div className="font-display text-lg font-bold text-slate-900">
              {topDestination.neighborhood.name}
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-700 font-semibold truncate">
              Score {topDestination.destinationScore.toFixed(1)} / 100 · {topDestination.neighborhood.districtTag}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
            <div className="text-xs font-medium text-slate-500">Strongest Prior-Stage Anchor</div>
            <div className="font-display text-lg font-bold text-slate-900">
              {biggestDrop.neighborhood.name}
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-600 font-semibold">
              {biggestDrop.scoreDelta.toFixed(1)} pts · Rank #{biggestDrop.originRank} → #{biggestDrop.destinationRank}
            </div>
          </div>
        </div>
      )}

      {/* Full Transition Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Neighbourhood</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">{originMeta.shortLabel}</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">{destMeta.shortLabel}</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Score Shift</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Rank Shift</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Migration Signal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {rows.map((row) => {
                const deltaFormatted =
                  row.scoreDelta > 0
                    ? `+${row.scoreDelta.toFixed(1)}`
                    : row.scoreDelta.toFixed(1);
                const rankFormatted =
                  row.rankDelta > 0
                    ? `↑ ${row.rankDelta}`
                    : row.rankDelta < 0
                      ? `↓ ${Math.abs(row.rankDelta)}`
                      : '0';

                return (
                  <tr key={row.neighborhood.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{row.neighborhood.name}</div>
                      <div className="text-[11px] text-slate-500">{row.neighborhood.districtTag}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                      {row.originScore.toFixed(1)}{' '}
                      <span className="text-slate-400">(#{row.originRank})</span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {row.destinationScore.toFixed(1)}{' '}
                      <span className="text-slate-400 font-normal">(#{row.destinationRank})</span>
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums font-semibold ${
                        row.scoreDelta > 0
                          ? 'text-emerald-700'
                          : row.scoreDelta < 0
                            ? 'text-rose-700'
                            : 'text-slate-500'
                      }`}
                    >
                      {deltaFormatted}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {rankFormatted}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {row.signal === 'rising' ? (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                          Rising Magnet
                        </span>
                      ) : row.signal === 'shifting-away' ? (
                        <span className="inline-flex items-center gap-1 font-medium text-slate-500">
                          <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
                          Shifting Away
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                          Steady Core
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
