import React, { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  CULTURAL_CIRCLES,
  FACTOR_META,
  PERSONA_CATEGORIES,
  PERSONA_PRESETS,
} from '../data/torontoNeighborhoods';
import type {
  CulturalCircleId,
  FactorKey,
  FactorWeights,
  HousingMode,
  HousingStyle,
  PersonaCategory,
  PersonaId,
} from '../types/housing';
import { formatCurrencyCad } from '../utils/scoring';

interface WeightingSidebarProps {
  personaId: PersonaId;
  weights: FactorWeights;
  selectedCircles: CulturalCircleId[];
  housingMode: HousingMode;
  housingStyle: HousingStyle;
  maxBudget: number;
  applyPersonaAffinity: boolean;
  onSelectPersona: (id: Exclude<PersonaId, 'custom'>) => void;
  onWeightChange: (key: FactorKey, value: number) => void;
  onResetWeights: () => void;
  onToggleCircle: (id: CulturalCircleId) => void;
  onHousingModeChange: (mode: HousingMode) => void;
  onHousingStyleChange: (style: HousingStyle) => void;
  onMaxBudgetChange: (budget: number) => void;
  onTogglePersonaAffinity: (enabled: boolean) => void;
}

export const WeightingSidebar: React.FC<WeightingSidebarProps> = ({
  personaId,
  weights,
  selectedCircles,
  housingMode,
  housingStyle,
  maxBudget,
  applyPersonaAffinity,
  onSelectPersona,
  onWeightChange,
  onResetWeights,
  onToggleCircle,
  onHousingModeChange,
  onHousingStyleChange,
  onMaxBudgetChange,
  onTogglePersonaAffinity,
}) => {
  const activePreset = PERSONA_PRESETS.find((p) => p.id === personaId);
  const [activeCategory, setActiveCategory] = useState<PersonaCategory>(
    activePreset?.category ?? 'campus-work'
  );

  useEffect(() => {
    if (activePreset && activePreset.category !== activeCategory) {
      setActiveCategory(activePreset.category);
    }
  }, [activePreset?.id]);

  const visiblePresets = PERSONA_PRESETS.filter((p) => p.category === activeCategory);

  const budgetMin = housingMode === 'rent' ? 2300 : 600000;
  const budgetMax = housingMode === 'rent' ? 3200 : 1500000;
  const budgetStep = housingMode === 'rent' ? 50 : 50000;
  const isUnlimited = maxBudget >= budgetMax;

  const lifestyleFactors = FACTOR_META.filter((f) => f.group === 'lifestyle');
  const assetFactors = FACTOR_META.filter((f) => f.group === 'asset');

  return (
    <aside
      aria-label="Lifestyle and factor weights"
      className="bg-white border border-slate-200 rounded-xl p-5 space-y-6"
    >
      {/* Step 1: Goal (Rent vs Buy/Landlord) & Identity */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-slate-900">
            01. Goal &amp; Identity
          </h2>
          <div
            className="inline-flex p-0.5 bg-slate-100 rounded-lg"
            role="group"
            aria-label="Rent or Buy mode"
          >
            <button
              type="button"
              onClick={() => onHousingModeChange('rent')}
              aria-pressed={housingMode === 'rent'}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                housingMode === 'rent'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Rent
            </button>
            <button
              type="button"
              onClick={() => onHousingModeChange('buy')}
              aria-pressed={housingMode === 'buy'}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                housingMode === 'buy'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Buy / Landlord
            </button>
          </div>
        </div>

        {/* 3-Group Identity Category Tabs (keeps 12 Toronto personas compact & scannable) */}
        <div
          className="grid grid-cols-3 gap-1 p-0.5 bg-slate-100 rounded-lg"
          role="tablist"
          aria-label="Identity categories"
        >
          {PERSONA_CATEGORIES.map((cat) => {
            const isTabActive = activeCategory === cat.id;
            const containsSelected = activePreset?.category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isTabActive}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-1.5 py-1.5 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap truncate cursor-pointer ${
                  isTabActive
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : containsSelected
                      ? 'text-[#C83228] hover:text-slate-900'
                      : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Lifestyle presets">
          {visiblePresets.map((preset) => {
            const isSelected = personaId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPersona(preset.id)}
                aria-pressed={isSelected}
                className={`px-2.5 py-2 text-left text-xs font-medium rounded-lg border transition-colors whitespace-nowrap truncate cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83228] ${
                  isSelected
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {preset.shortLabel}
              </button>
            );
          })}
        </div>

        {activePreset ? (
          <p className="text-xs leading-relaxed text-slate-600">{activePreset.summary}</p>
        ) : (
          <p className="text-xs leading-relaxed text-slate-600">
            Customizing factor priorities directly. Pick any persona above to anchor classic Toronto corridors.
          </p>
        )}

        {activePreset && (
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={applyPersonaAffinity}
              onChange={(e) => onTogglePersonaAffinity(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 accent-[#C83228] cursor-pointer"
            />
            <span>Include life-stage corridor affinity</span>
          </label>
        )}

        <div className="space-y-2 pt-1">
          <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Building archetype filter">
            {(
              [
                { id: 'all', label: 'All Homes' },
                { id: 'condo', label: 'Landmark Condos' },
                { id: 'character', label: 'Character Homes' },
                { id: 'mixed', label: 'Lofts & Mixed' },
              ] as const
            ).map((opt) => {
              const active = housingStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onHousingStyleChange(opt.id)}
                  aria-pressed={active}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap truncate cursor-pointer ${
                    active
                      ? 'bg-[#C83228]/10 text-[#991B1B] border-[#C83228]/35'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="budget-ceiling" className="font-medium text-slate-600">
                {housingMode === 'rent' ? 'Max 1BR Rent' : 'Max Median Purchase'}
              </label>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {isUnlimited ? 'No limit' : formatCurrencyCad(maxBudget, housingMode)}
              </span>
            </div>
            <input
              id="budget-ceiling"
              type="range"
              min={budgetMin}
              max={budgetMax}
              step={budgetStep}
              value={Math.min(Math.max(maxBudget, budgetMin), budgetMax)}
              onChange={(e) => onMaxBudgetChange(Number(e.target.value))}
              className="w-full sixscale-slider bg-slate-200"
            />
          </div>
        </div>
      </section>

      <hr className="border-slate-100" />

      {/* Step 2: Lifestyle Weights */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-slate-900">
            02. Lifestyle Factors
          </h2>
          <button
            type="button"
            onClick={onResetWeights}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            Equalize
          </button>
        </div>

        <div className="space-y-2.5">
          {lifestyleFactors.map((factor) => {
            const val = weights[factor.key];
            return (
              <div key={factor.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor={`weight-${factor.key}`}
                    className="font-medium text-slate-700"
                    title={factor.description}
                  >
                    {factor.label}
                  </label>
                  <span className="font-mono tabular-nums text-[11px] font-semibold text-slate-600 w-7 text-right">
                    {val}
                  </span>
                </div>
                <input
                  id={`weight-${factor.key}`}
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={val}
                  onChange={(e) => onWeightChange(factor.key, Number(e.target.value))}
                  className="w-full sixscale-slider"
                  style={{
                    background: `linear-gradient(to right, #C83228 0%, #C83228 ${val}%, #E2E8F0 ${val}%, #E2E8F0 100%)`,
                  }}
                />
              </div>
            );
          })}
        </div>
      </section>

      <hr className="border-slate-100" />

      {/* Step 3: Building, Management & Landlord Asset Quality */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-slate-900">
            03. Building &amp; Landlord
          </h2>
          {housingMode === 'buy' && (
            <span className="text-[11px] font-semibold text-[#C83228]">1.35× Buy Boost</span>
          )}
        </div>
        <p className="text-xs leading-relaxed text-slate-500">
          Weighs developer build quality, property management, agent reputation, and resident satisfaction.
        </p>

        <div className="space-y-2.5">
          {assetFactors.map((factor) => {
            const val = weights[factor.key];
            return (
              <div key={factor.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor={`weight-${factor.key}`}
                    className="font-medium text-slate-700"
                    title={factor.description}
                  >
                    {factor.label}
                  </label>
                  <span className="font-mono tabular-nums text-[11px] font-semibold text-slate-600 w-7 text-right">
                    {val}
                  </span>
                </div>
                <input
                  id={`weight-${factor.key}`}
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={val}
                  onChange={(e) => onWeightChange(factor.key, Number(e.target.value))}
                  className="w-full sixscale-slider"
                  style={{
                    background: `linear-gradient(to right, #0F172A 0%, #0F172A ${val}%, #E2E8F0 ${val}%, #E2E8F0 100%)`,
                  }}
                />
              </div>
            );
          })}
        </div>
      </section>

      <hr className="border-slate-100" />

      {/* Step 4: Cultural Circle Anchors */}
      <section className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-slate-900">
            04. Cultural Circles
          </h2>
          <span className="text-xs text-slate-500">
            {selectedCircles.length === 0 ? 'All circles' : `${selectedCircles.length} pinned`}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Cultural circle anchors">
          {CULTURAL_CIRCLES.map((circle) => {
            const active = selectedCircles.includes(circle.id);
            return (
              <button
                key={circle.id}
                type="button"
                onClick={() => onToggleCircle(circle.id)}
                aria-pressed={active}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83228] ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {circle.label}
              </button>
            );
          })}
        </div>
      </section>
    </aside>
  );
};
