import { useEffect, useMemo, useState } from 'react';
import { PERSONA_PRESETS, TORONTO_NEIGHBORHOODS } from './data/torontoNeighborhoods';
import type {
  CommuteAnchorId,
  CulturalCircleId,
  FactorKey,
  FactorWeights,
  HousingMode,
  HousingStyle,
  PersonaId,
  SavedProfile,
  ShortlistEntry,
} from './types/housing';
import type { MapFocusLayer } from './types/mapLayers';
import { formatCurrencyCad, scoreNeighborhoods } from './utils/scoring';
import {
  fetchProfiles,
  fetchShortlist,
  loadLocalProfiles,
  loadLocalShortlist,
  persistProfile,
  removeProfile,
  removeShortlistEntry,
  upsertShortlistEntry,
} from './lib/storage';
import { TopBar, type ActiveTab } from './components/TopBar';
import { WeightingSidebar } from './components/WeightingSidebar';
import { TorontoMap } from './components/TorontoMap';
import { NeighborhoodInspector } from './components/NeighborhoodInspector';
import { NeighborhoodList } from './components/NeighborhoodList';
import { CompareView } from './components/CompareView';
import { LifeStageTransferView } from './components/LifeStageTransferView';
import { SavedProfilesView } from './components/SavedProfilesView';
import { SaveProfileModal } from './components/SaveProfileModal';
import { ScoreDots } from './components/ScoreDots';

const DEFAULT_PRESET = PERSONA_PRESETS[0]; // Working Professional
const RENT_MAX = 3200;
const BUY_MAX = 1500000;
const VALID_NEIGHBORHOOD_IDS = new Set(TORONTO_NEIGHBORHOODS.map((n) => n.id));

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('explorer');

  // Weighting & filter state
  const [personaId, setPersonaId] = useState<PersonaId>(DEFAULT_PRESET.id);
  const [applyPersonaAffinity, setApplyPersonaAffinity] = useState<boolean>(true);
  const [weights, setWeights] = useState<FactorWeights>({ ...DEFAULT_PRESET.weights });
  const [selectedCircles, setSelectedCircles] = useState<CulturalCircleId[]>([
    ...DEFAULT_PRESET.defaultCulturalCircles,
  ]);
  const [housingMode, setHousingMode] = useState<HousingMode>('rent');
  const [housingStyle, setHousingStyle] = useState<HousingStyle>('all');
  const [maxBudget, setMaxBudget] = useState<number>(RENT_MAX);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // 3D Map & commute visualization state
  const [focusLayer, setFocusLayer] = useState<MapFocusLayer>('overview');
  const [commuteAnchor, setCommuteAnchor] = useState<CommuteAnchorId>(
    DEFAULT_PRESET.defaultCommuteAnchor
  );
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState<boolean>(false);

  // Explorer selection & comparison
  const [selectedNeighborhoodId, setSelectedNeighborhoodId] = useState<string | null>('the-well');
  const [compareIds, setCompareIds] = useState<string[]>([
    'the-well',
    '3-gloucester',
    '55-charles',
  ]);

  // Life-stage transfer simulator state
  const [originStage, setOriginStage] = useState<Exclude<PersonaId, 'custom'>>('uoft-student');
  const [destinationStage, setDestinationStage] =
    useState<Exclude<PersonaId, 'custom'>>('post-grad');

  // Persisted state (localStorage + Supabase)
  const [savedProfiles, setSavedProfiles] = useState<SavedProfile[]>(() => loadLocalProfiles());
  const [shortlist, setShortlist] = useState<ShortlistEntry[]>(() => loadLocalShortlist());
  const [isSaveModalOpen, setIsSaveModalOpen] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    const handleQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void fetchProfiles().then((rows) => {
      if (!cancelled) setSavedProfiles(rows);
    });
    void fetchShortlist().then((rows) => {
      if (!cancelled) setShortlist(rows);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const showNotice = (msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => {
      setStatusNotice((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  const effectivePersonaForScoring: PersonaId =
    personaId !== 'custom' && applyPersonaAffinity ? personaId : 'custom';

  const budgetCeiling =
    (housingMode === 'rent' && maxBudget >= RENT_MAX) ||
    (housingMode === 'buy' && maxBudget >= BUY_MAX)
      ? undefined
      : maxBudget;

  // Filtered + ranked neighborhoods for Explorer
  const scoredNeighborhoods = useMemo(
    () =>
      scoreNeighborhoods(TORONTO_NEIGHBORHOODS, {
        weights,
        personaId: effectivePersonaForScoring,
        selectedCircles,
        housingMode,
        housingStyle,
        maxBudget: budgetCeiling,
        searchQuery,
      }),
    [
      weights,
      effectivePersonaForScoring,
      selectedCircles,
      housingMode,
      housingStyle,
      budgetCeiling,
      searchQuery,
    ]
  );

  // Unfiltered full ranking for Compare & Shortlist views
  const allScoredNeighborhoods = useMemo(
    () =>
      scoreNeighborhoods(TORONTO_NEIGHBORHOODS, {
        weights,
        personaId: effectivePersonaForScoring,
        selectedCircles,
        housingMode,
      }),
    [weights, effectivePersonaForScoring, selectedCircles, housingMode]
  );

  // Ensure selected neighborhood always points to a visible item if available
  const activeScored = useMemo(() => {
    if (scoredNeighborhoods.length === 0) return null;
    return (
      scoredNeighborhoods.find((s) => s.neighborhood.id === selectedNeighborhoodId) ??
      scoredNeighborhoods[0]
    );
  }, [scoredNeighborhoods, selectedNeighborhoodId]);

  const shortlistMap = useMemo(
    () => new Map(shortlist.map((entry) => [entry.neighborhoodId, entry])),
    [shortlist]
  );
  const shortlistIds = useMemo(() => new Set(shortlistMap.keys()), [shortlistMap]);

  const handleSelectPersona = (id: Exclude<PersonaId, 'custom'>) => {
    const preset = PERSONA_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setPersonaId(id);
    setApplyPersonaAffinity(true);
    setWeights({ ...preset.weights });
    setSelectedCircles([...preset.defaultCulturalCircles]);
    setHousingStyle(preset.preferredStyle);
    setCommuteAnchor(preset.defaultCommuteAnchor);

    const nextMode = preset.defaultHousingMode ?? housingMode;
    if (preset.defaultHousingMode && preset.defaultHousingMode !== housingMode) {
      setHousingMode(preset.defaultHousingMode);
      setMaxBudget(preset.defaultHousingMode === 'rent' ? RENT_MAX : BUY_MAX);
    }

    // Jump selection to the #1 condo/neighbourhood for the newly chosen persona
    const nextRanked = scoreNeighborhoods(TORONTO_NEIGHBORHOODS, {
      weights: preset.weights,
      personaId: id,
      selectedCircles: preset.defaultCulturalCircles,
      housingMode: nextMode,
      housingStyle: preset.preferredStyle,
      maxBudget:
        preset.defaultHousingMode && preset.defaultHousingMode !== housingMode
          ? undefined
          : budgetCeiling,
      searchQuery,
    });
    if (nextRanked[0]) {
      setSelectedNeighborhoodId(nextRanked[0].neighborhood.id);
    }
  };

  const handleWeightChange = (key: FactorKey, value: number) => {
    setWeights((prev) => ({ ...prev, [key]: value }));
    setPersonaId('custom');
  };

  const handleResetWeights = () => {
    setWeights({
      transit: 70,
      parks: 70,
      quietness: 70,
      walkability: 70,
      groceries: 70,
      dining: 70,
      social: 70,
      cultural: 70,
      management: 70,
      satisfaction: 70,
    });
    setPersonaId('custom');
  };

  const handleToggleCircle = (id: CulturalCircleId) => {
    setSelectedCircles((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleHousingModeChange = (mode: HousingMode) => {
    setHousingMode(mode);
    setMaxBudget(mode === 'rent' ? RENT_MAX : BUY_MAX);
  };

  const handleResetFilters = () => {
    setHousingStyle('all');
    setMaxBudget(housingMode === 'rent' ? RENT_MAX : BUY_MAX);
    setSearchQuery('');
  };

  const handleToggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const handleToggleShortlist = async (id: string) => {
    if (shortlistIds.has(id)) {
      const updated = await removeShortlistEntry(id, shortlist);
      setShortlist(updated);
    } else {
      const updated = await upsertShortlistEntry(
        { neighborhoodId: id, note: '', savedAt: new Date().toISOString() },
        shortlist
      );
      setShortlist(updated);
    }
  };

  const handleSaveNote = async (id: string, note: string) => {
    const updated = await upsertShortlistEntry(
      { neighborhoodId: id, note, savedAt: new Date().toISOString() },
      shortlist
    );
    setShortlist(updated);
  };

  const handleConfirmSaveProfile = async (name: string) => {
    const newProfile: SavedProfile = {
      id: `prof_${Date.now()}`,
      name,
      personaId,
      housingMode,
      housingStyle,
      maxBudget,
      weights: { ...weights },
      culturalCircles: [...selectedCircles],
      compareIds: [...compareIds],
      createdAt: new Date().toISOString(),
    };

    const updated = await persistProfile(newProfile, savedProfiles);
    setSavedProfiles(updated);
    setIsSaveModalOpen(false);
    showNotice(`Saved profile "${name}"`);
  };

  const handleLoadProfile = (profile: SavedProfile) => {
    setPersonaId(profile.personaId);
    setApplyPersonaAffinity(profile.personaId !== 'custom');
    // Safely backfill management & satisfaction for profiles saved before the 10-factor upgrade
    setWeights({
      ...profile.weights,
      management: profile.weights.management ?? 65,
      satisfaction: profile.weights.satisfaction ?? 70,
    });
    setSelectedCircles([...profile.culturalCircles]);
    setHousingMode(profile.housingMode);
    setHousingStyle(profile.housingStyle);
    setMaxBudget(profile.maxBudget);
    const validCompareIds = (profile.compareIds ?? []).filter((id) =>
      VALID_NEIGHBORHOOD_IDS.has(id)
    );
    if (validCompareIds.length > 0) {
      setCompareIds(validCompareIds);
    }
    setActiveTab('explorer');
    showNotice(`Loaded "${profile.name}"`);
  };

  const handleDeleteProfile = async (id: string) => {
    const updated = await removeProfile(id, savedProfiles);
    setSavedProfiles(updated);
  };

  const handleApplyDestinationInExplorer = (id: Exclude<PersonaId, 'custom'>) => {
    handleSelectPersona(id);
    setActiveTab('explorer');
  };

  const topMatch = scoredNeighborhoods[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-slate-900">
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <TopBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        compareCount={compareIds.length}
        savedCount={savedProfiles.length + shortlist.length}
        onOpenSaveModal={() => setIsSaveModalOpen(true)}
      />

      {/* Transient confirmation toast */}
      {statusNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-40 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-md"
        >
          {statusNotice}
        </div>
      )}

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-4 sm:py-5">
        {activeTab === 'explorer' && (
          <div className="space-y-4">
            {/* Compact Map-First Header Strip */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="min-w-0">
                <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 truncate">
                  Downtown Toronto 3D Condo &amp; Lifestyle Map
                </h1>
              </div>

              {topMatch && (
                <div className="flex items-center gap-5 sm:gap-7 text-xs shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500">Top Match:</span>
                    <span className="font-semibold text-slate-900">
                      {topMatch.neighborhood.shortMapName}
                    </span>
                    <ScoreDots
                      score={topMatch.totalScore}
                      maxDots={5}
                      tone="accent"
                      size="sm"
                      label="Top match fit"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-500">
                      {housingMode === 'rent' ? '1BR:' : 'Buy:'}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      {formatCurrencyCad(
                        housingMode === 'rent'
                          ? topMatch.neighborhood.avgRent1Br
                          : topMatch.neighborhood.avgBuyPrice,
                        housingMode
                      )}
                    </span>
                  </div>
                  <div className="hidden sm:flex items-center gap-1.5">
                    <span className="text-slate-500">
                      {housingMode === 'rent' ? 'Builder:' : 'Yield:'}
                    </span>
                    <span className="font-semibold text-slate-900">
                      {housingMode === 'rent'
                        ? topMatch.neighborhood.developer
                        : `${topMatch.neighborhood.estGrossYieldPct.toFixed(1)}%`}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Main 2-column Map-First Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-4 xl:col-span-3">
                <WeightingSidebar
                  personaId={personaId}
                  weights={weights}
                  selectedCircles={selectedCircles}
                  housingMode={housingMode}
                  housingStyle={housingStyle}
                  maxBudget={maxBudget}
                  applyPersonaAffinity={applyPersonaAffinity}
                  onSelectPersona={handleSelectPersona}
                  onWeightChange={handleWeightChange}
                  onResetWeights={handleResetWeights}
                  onToggleCircle={handleToggleCircle}
                  onHousingModeChange={handleHousingModeChange}
                  onHousingStyleChange={setHousingStyle}
                  onMaxBudgetChange={setMaxBudget}
                  onTogglePersonaAffinity={setApplyPersonaAffinity}
                />
              </div>

              <div className="lg:col-span-8 xl:col-span-9 space-y-6 min-w-0">
                <TorontoMap
                  scoredNeighborhoods={scoredNeighborhoods}
                  selectedId={activeScored?.neighborhood.id ?? null}
                  housingMode={housingMode}
                  commuteAnchor={commuteAnchor}
                  focusLayer={focusLayer}
                  onFocusLayerChange={setFocusLayer}
                  onCommuteAnchorChange={setCommuteAnchor}
                  onSelectNeighborhood={setSelectedNeighborhoodId}
                  onJumpToInspector={() => {
                    document
                      .getElementById('neighborhood-inspector')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                />

                <div id="neighborhood-inspector">
                  <NeighborhoodInspector
                    scored={activeScored}
                    weights={weights}
                    selectedCircles={selectedCircles}
                    housingMode={housingMode}
                    commuteAnchor={commuteAnchor}
                    isCompared={
                      activeScored ? compareIds.includes(activeScored.neighborhood.id) : false
                    }
                    compareFull={compareIds.length >= 3}
                    isShortlisted={
                      activeScored ? shortlistIds.has(activeScored.neighborhood.id) : false
                    }
                    existingNote={
                      activeScored
                        ? shortlistMap.get(activeScored.neighborhood.id)?.note ?? ''
                        : ''
                    }
                    onToggleCompare={handleToggleCompare}
                    onToggleShortlist={handleToggleShortlist}
                    onSaveNote={handleSaveNote}
                  />
                </div>

                <NeighborhoodList
                  items={scoredNeighborhoods}
                  selectedId={activeScored?.neighborhood.id ?? null}
                  compareIds={compareIds}
                  shortlistIds={shortlistIds}
                  housingMode={housingMode}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  onSelect={setSelectedNeighborhoodId}
                  onToggleCompare={handleToggleCompare}
                  onToggleShortlist={handleToggleShortlist}
                  onResetFilters={handleResetFilters}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'compare' && (
          <CompareView
            compareIds={compareIds}
            allScored={allScoredNeighborhoods}
            housingMode={housingMode}
            onToggleCompare={handleToggleCompare}
            onLoadQuickCompare={setCompareIds}
            onSaveComparison={() => setIsSaveModalOpen(true)}
          />
        )}

        {activeTab === 'transfer' && (
          <LifeStageTransferView
            originPersona={originStage}
            destinationPersona={destinationStage}
            onOriginChange={setOriginStage}
            onDestinationChange={setDestinationStage}
            onApplyDestinationInExplorer={handleApplyDestinationInExplorer}
          />
        )}

        {activeTab === 'saved' && (
          <SavedProfilesView
            profiles={savedProfiles}
            shortlist={shortlist}
            scoredNeighborhoods={allScoredNeighborhoods}
            onLoadProfile={handleLoadProfile}
            onDeleteProfile={handleDeleteProfile}
            onInspectNeighborhood={(id) => {
              setSelectedNeighborhoodId(id);
              setActiveTab('explorer');
            }}
            onRemoveShortlist={async (id) => {
              const updated = await removeShortlistEntry(id, shortlist);
              setShortlist(updated);
            }}
            onOpenSaveModal={() => setIsSaveModalOpen(true)}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>SixScale · Downtown Toronto Condo &amp; Neighbourhood Quantifier</span>
          <span>Benchmarks reflect Downtown &amp; Core Toronto corridors (CAD)</span>
        </div>
      </footer>

      <SaveProfileModal
        isOpen={isSaveModalOpen}
        personaId={personaId}
        housingMode={housingMode}
        maxBudget={maxBudget}
        weights={weights}
        culturalCircles={selectedCircles}
        compareIds={compareIds}
        onClose={() => setIsSaveModalOpen(false)}
        onConfirmSave={handleConfirmSaveProfile}
      />
    </div>
  );
}
