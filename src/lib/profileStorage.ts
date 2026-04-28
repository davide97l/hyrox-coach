import { HyresultAthleteProfile, UserProfile } from '@/types';

export const PROFILE_STORAGE_KEY = 'hyrox-profile';
export const PROFILE_UPDATED_EVENT = 'hyrox-profile-updated';
export const HYRESULT_LOOKUP_STORAGE_KEY = 'hyrox-last-hyresult-lookup';

function normalizeHyresultProfile(profile: HyresultAthleteProfile): HyresultAthleteProfile {
  return {
    ...profile,
    sourceUrls: Array.isArray(profile.sourceUrls) ? profile.sourceUrls.filter((item): item is string => typeof item === 'string') : undefined,
    personalBests: Array.isArray(profile.personalBests) ? profile.personalBests : [],
    splitStats: Array.isArray(profile.splitStats) ? profile.splitStats : [],
    recentRaces: Array.isArray(profile.recentRaces) ? profile.recentRaces : [],
    knownPartners: Array.isArray(profile.knownPartners) ? profile.knownPartners : [],
    averageSoloStationSplits: profile.averageSoloStationSplits ?? undefined,
  };
}

function normalizeStoredProfile(profile: UserProfile): UserProfile {
  if (!profile.hyresultProfile) {
    return profile;
  }

  return {
    ...profile,
    hyresultProfile: normalizeHyresultProfile(profile.hyresultProfile),
  };
}

export function loadStoredProfile(): UserProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return null;

    return normalizeStoredProfile(JSON.parse(raw) as UserProfile);
  } catch {
    return null;
  }
}

export function saveStoredProfile(profile: UserProfile): void {
  localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(normalizeStoredProfile(profile)));
  window.dispatchEvent(new Event(PROFILE_UPDATED_EVENT));
}

export function loadStoredHyresultLookupProfile(): HyresultAthleteProfile | null {
  try {
    const raw = localStorage.getItem(HYRESULT_LOOKUP_STORAGE_KEY);
    if (!raw) return null;

    return normalizeHyresultProfile(JSON.parse(raw) as HyresultAthleteProfile);
  } catch {
    return null;
  }
}

export function saveStoredHyresultLookupProfile(profile: HyresultAthleteProfile): void {
  localStorage.setItem(HYRESULT_LOOKUP_STORAGE_KEY, JSON.stringify(normalizeHyresultProfile(profile)));
}