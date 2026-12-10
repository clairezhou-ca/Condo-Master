import type { SavedProfile, ShortlistEntry } from '../types/housing';
import { supabase } from './supabase';

const PROFILES_STORAGE_KEY = 'sixscale.saved_profiles.v1';
const SHORTLIST_STORAGE_KEY = 'sixscale.shortlist.v1';

interface HousingProfileRow {
  id: string;
  name: string;
  persona_id: SavedProfile['personaId'];
  housing_mode: SavedProfile['housingMode'];
  housing_style: SavedProfile['housingStyle'];
  max_budget: number;
  weights: SavedProfile['weights'];
  cultural_circles: SavedProfile['culturalCircles'];
  compare_ids: string[];
  created_at: string;
}

interface ShortlistRow {
  neighborhood_id: string;
  note: string;
  saved_at: string;
}

export function loadLocalProfiles(): SavedProfile[] {
  try {
    const raw = window.localStorage.getItem(PROFILES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((p) => ({
      ...p,
      compareIds: Array.isArray(p.compareIds) ? p.compareIds : [],
    }));
  } catch {
    return [];
  }
}

export function saveLocalProfiles(profiles: SavedProfile[]): void {
  try {
    window.localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(profiles));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadLocalShortlist(): ShortlistEntry[] {
  try {
    const raw = window.localStorage.getItem(SHORTLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalShortlist(entries: ShortlistEntry[]): void {
  try {
    window.localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota issues
  }
}

export async function fetchProfiles(): Promise<SavedProfile[]> {
  const local = loadLocalProfiles();
  if (!supabase) return local;

  try {
    const { data, error } = await supabase
      .from('housing_profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) return local;

    const mapped: SavedProfile[] = (data as HousingProfileRow[]).map((row) => ({
      id: row.id,
      name: row.name,
      personaId: row.persona_id,
      housingMode: row.housing_mode,
      housingStyle: row.housing_style,
      maxBudget: Number(row.max_budget),
      weights: row.weights,
      culturalCircles: Array.isArray(row.cultural_circles) ? row.cultural_circles : [],
      compareIds: Array.isArray(row.compare_ids) ? row.compare_ids : [],
      createdAt: row.created_at,
    }));

    saveLocalProfiles(mapped);
    return mapped;
  } catch {
    return local;
  }
}

export async function persistProfile(
  profile: SavedProfile,
  existing: SavedProfile[]
): Promise<SavedProfile[]> {
  const next = [profile, ...existing.filter((p) => p.id !== profile.id)];
  saveLocalProfiles(next);

  if (supabase) {
    try {
      await supabase.from('housing_profiles').upsert({
        id: profile.id,
        name: profile.name,
        persona_id: profile.personaId,
        housing_mode: profile.housingMode,
        housing_style: profile.housingStyle,
        max_budget: profile.maxBudget,
        weights: profile.weights,
        cultural_circles: profile.culturalCircles,
        compare_ids: profile.compareIds,
        created_at: profile.createdAt,
      });
    } catch {
      // Local persistence already succeeded
    }
  }

  return next;
}

export async function removeProfile(
  id: string,
  existing: SavedProfile[]
): Promise<SavedProfile[]> {
  const next = existing.filter((p) => p.id !== id);
  saveLocalProfiles(next);

  if (supabase) {
    try {
      await supabase.from('housing_profiles').delete().eq('id', id);
    } catch {
      // Local removal already succeeded
    }
  }

  return next;
}

export async function fetchShortlist(): Promise<ShortlistEntry[]> {
  const local = loadLocalShortlist();
  if (!supabase) return local;

  try {
    const { data, error } = await supabase
      .from('neighborhood_shortlist')
      .select('*')
      .order('saved_at', { ascending: false });

    if (error || !data) return local;

    const mapped: ShortlistEntry[] = (data as ShortlistRow[]).map((row) => ({
      neighborhoodId: row.neighborhood_id,
      note: row.note ?? '',
      savedAt: row.saved_at,
    }));

    saveLocalShortlist(mapped);
    return mapped;
  } catch {
    return local;
  }
}

export async function upsertShortlistEntry(
  entry: ShortlistEntry,
  existing: ShortlistEntry[]
): Promise<ShortlistEntry[]> {
  const next = [entry, ...existing.filter((e) => e.neighborhoodId !== entry.neighborhoodId)];
  saveLocalShortlist(next);

  if (supabase) {
    try {
      await supabase.from('neighborhood_shortlist').upsert({
        neighborhood_id: entry.neighborhoodId,
        note: entry.note,
        saved_at: entry.savedAt,
      });
    } catch {
      // Local persistence already succeeded
    }
  }

  return next;
}

export async function removeShortlistEntry(
  neighborhoodId: string,
  existing: ShortlistEntry[]
): Promise<ShortlistEntry[]> {
  const next = existing.filter((e) => e.neighborhoodId !== neighborhoodId);
  saveLocalShortlist(next);

  if (supabase) {
    try {
      await supabase
        .from('neighborhood_shortlist')
        .delete()
        .eq('neighborhood_id', neighborhoodId);
    } catch {
      // Local removal already succeeded
    }
  }

  return next;
}
