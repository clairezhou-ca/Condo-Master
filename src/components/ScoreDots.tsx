import React from 'react';
import { scoreToDotCount } from '../utils/scoring';

interface ScoreDotsProps {
  score: number;
  maxDots?: number;
  tone?: 'accent' | 'ink' | 'muted';
  size?: 'sm' | 'md';
  label?: string;
}

export const ScoreDots: React.FC<ScoreDotsProps> = ({
  score,
  maxDots = 10,
  tone = 'ink',
  size = 'md',
  label,
}) => {
  const filled = scoreToDotCount(score, maxDots);
  const rounded = Math.round(score);

  const filledClass =
    tone === 'accent'
      ? 'bg-[#C83228]'
      : tone === 'muted'
        ? 'bg-slate-500'
        : 'bg-slate-900';

  const dotSizeClass = size === 'sm' ? 'w-1.5 h-1.5' : 'w-2 h-2';
  const gapClass = size === 'sm' ? 'gap-[3px]' : 'gap-1';

  return (
    <span
      role="img"
      aria-label={label ? `${label}: ${rounded} out of 100 (${filled} of ${maxDots} dots)` : `${rounded} out of 100 (${filled} of ${maxDots} dots)`}
      title={`${rounded} / 100`}
      className={`inline-flex items-center ${gapClass} shrink-0`}
    >
      {Array.from({ length: maxDots }, (_, idx) => {
        const isFilled = idx < filled;
        return (
          <span
            key={idx}
            aria-hidden="true"
            className={`${dotSizeClass} rounded-full transition-colors ${
              isFilled ? filledClass : 'bg-slate-200'
            }`}
          />
        );
      })}
    </span>
  );
};
