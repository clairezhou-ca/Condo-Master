import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { CULTURAL_CIRCLES, FACTOR_META, TORONTO_NEIGHBORHOODS } from '../data/torontoNeighborhoods';
import type { CulturalCircleId, FactorWeights, HousingMode, PersonaId } from '../types/housing';
import { formatCurrencyCad } from '../utils/scoring';

interface SaveProfileModalProps {
  isOpen: boolean;
  personaId: PersonaId;
  housingMode: HousingMode;
  maxBudget: number;
  weights: FactorWeights;
  culturalCircles: CulturalCircleId[];
  compareIds: string[];
  onClose: () => void;
  onConfirmSave: (name: string) => void;
}

const FACTOR_LABELS = Object.fromEntries(FACTOR_META.map((f) => [f.key, f.shortLabel]));
const NEIGHBORHOOD_NAMES = Object.fromEntries(TORONTO_NEIGHBORHOODS.map((n) => [n.id, n.name]));
const CULTURAL_LABELS = Object.fromEntries(CULTURAL_CIRCLES.map((c) => [c.id, c.label]));

export const SaveProfileModal: React.FC<SaveProfileModalProps> = ({
  isOpen,
  housingMode,
  maxBudget,
  weights,
  culturalCircles,
  compareIds,
  onClose,
  onConfirmSave,
}) => {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setName('');
      setError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const topFactors = Object.entries(weights)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([k, v]) => `${FACTOR_LABELS[k] ?? k} (${v})`)
    .join(', ');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a name for this housing weight profile.');
      return;
    }
    onConfirmSave(trimmed);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-profile-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-5 shadow-lg">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="save-profile-title" className="font-display text-lg font-bold text-slate-900">
              Save Weight Profile
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Store your current factor weights, cultural circle pins, and comparison selection.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close save profile dialog"
            className="p-1 text-slate-400 hover:text-slate-800 rounded cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="profile-name-input" className="block text-xs font-semibold text-slate-800">
              Profile Name
            </label>
            <input
              id="profile-name-input"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g., Post-UofT Grad — Waterfront vs Annex"
              autoFocus
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
            {error && (
              <p role="alert" className="text-xs font-medium text-[#C83228]">
                {error}
              </p>
            )}
          </div>

          <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3.5 space-y-1.5 text-xs text-slate-600">
            <div>
              <span className="font-semibold text-slate-800">Top weights:</span> {topFactors}
            </div>
            <div>
              <span className="font-semibold text-slate-800">Mode &amp; cap:</span>{' '}
              {housingMode === 'rent' ? 'Rent' : 'Buy'} ·{' '}
              <span className="font-mono tabular-nums">{formatCurrencyCad(maxBudget, housingMode)}</span>
            </div>
            {culturalCircles.length > 0 && (
              <div>
                <span className="font-semibold text-slate-800">Cultural circles:</span>{' '}
                {culturalCircles.map((id) => CULTURAL_LABELS[id] ?? id).join(', ')}
              </div>
            )}
            {compareIds.length > 0 && (
              <div>
                <span className="font-semibold text-slate-800">Compared corridors:</span>{' '}
                {compareIds.map((id) => NEIGHBORHOOD_NAMES[id] ?? id).join(' vs. ')}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#C83228] hover:bg-[#AE2920] rounded-lg transition-colors cursor-pointer"
            >
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
