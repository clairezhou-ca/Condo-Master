import React from 'react';
import type {
  CommuteAnchorId,
  HousingMode,
  ScoredNeighborhood,
} from '../types/housing';
import type { MapFocusLayer } from '../types/mapLayers';
import { GoogleTorontoMap } from './GoogleTorontoMap';

interface TorontoMapProps {
  scoredNeighborhoods: ScoredNeighborhood[];
  selectedId: string | null;
  housingMode: HousingMode;
  commuteAnchor: CommuteAnchorId;
  focusLayer: MapFocusLayer;
  onFocusLayerChange: (layer: MapFocusLayer) => void;
  onCommuteAnchorChange: (anchor: CommuteAnchorId) => void;
  onSelectNeighborhood: (id: string) => void;
  onJumpToInspector?: () => void;
}

export const TorontoMap: React.FC<TorontoMapProps> = ({
  scoredNeighborhoods,
  selectedId,
  housingMode,
  commuteAnchor,
  focusLayer,
  onFocusLayerChange,
  onCommuteAnchorChange,
  onSelectNeighborhood,
  onJumpToInspector,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
      {/* Minimal 3D Map Legend Strip */}
      <div className="px-4 py-2 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <span className="font-semibold text-slate-800">
          3D Interactive Downtown Toronto Map
        </span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span
              className="w-2.5 h-3.5 rounded-[2px] border border-[#C83228] bg-gradient-to-t from-[#C83228] via-[#C83228] to-white inline-block"
              aria-hidden="true"
            />
            3D Bar = Fit Score
          </span>
          <span className="hidden sm:inline text-slate-300">|</span>
          <span className="hidden sm:inline whitespace-nowrap">
            Click any pin to spotlight &amp; dim background
          </span>
        </div>
      </div>

      <GoogleTorontoMap
        scoredNeighborhoods={scoredNeighborhoods}
        selectedId={selectedId}
        commuteAnchor={commuteAnchor}
        housingMode={housingMode}
        focusLayer={focusLayer}
        onFocusLayerChange={onFocusLayerChange}
        onCommuteAnchorChange={onCommuteAnchorChange}
        onSelectNeighborhood={onSelectNeighborhood}
        onJumpToInspector={onJumpToInspector}
      />
    </div>
  );
};
