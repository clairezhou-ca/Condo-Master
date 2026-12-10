import React from 'react';

export type ActiveTab = 'explorer' | 'compare' | 'transfer' | 'saved';

interface TopBarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  compareCount: number;
  savedCount: number;
  onOpenSaveModal: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onTabChange,
  compareCount,
  savedCount,
  onOpenSaveModal,
}) => {
  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'explorer', label: 'Explorer' },
    { id: 'compare', label: compareCount > 0 ? `Compare (${compareCount})` : 'Compare' },
    { id: 'transfer', label: 'Life-Stage Transfer' },
    { id: 'saved', label: savedCount > 0 ? `Saved (${savedCount})` : 'Saved Profiles' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#explorer"
          onClick={(e) => {
            e.preventDefault();
            onTabChange('explorer');
          }}
          className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C83228] rounded"
        >
          SixScale
        </a>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-4 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83228] ${
                  isActive
                    ? 'text-slate-900 font-semibold'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#C83228]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenSaveModal}
            className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#C83228] hover:bg-[#AE2920] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83228]"
          >
            Save Profile
          </button>
        </div>
      </div>

      {/* Mobile navigation strip (compact single-row, keeps sticky height well under 15% of 844px) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden border-t border-slate-100 px-3 flex items-center justify-between gap-1 overflow-x-auto"
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`px-2.5 py-2.5 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                isActive
                  ? 'border-[#C83228] text-slate-900 font-semibold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
