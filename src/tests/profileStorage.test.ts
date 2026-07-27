/**
 * Tests for profileStorage.ts — localStorage profile persistence
 */
import { describe, it, expect, beforeEach } from 'vitest';
import {
  loadStoredProfile,
  saveStoredProfile,
  loadStoredHyresultLookupProfile,
  saveStoredHyresultLookupProfile,
  PROFILE_STORAGE_KEY,
  PROFILE_UPDATED_EVENT,
  HYRESULT_LOOKUP_STORAGE_KEY,
} from '@/lib/profileStorage';
import type { UserProfile, HyresultAthleteProfile } from '@/types';

function makeUserProfile(overrides?: Partial<UserProfile>): UserProfile {
  return {
    gender: 'male',
    hyroxOpenPB: 3900,
    hyroxProPB: 3600,
    runningPBs: { fiveKm: 1200, tenKm: 2700 },
    stationTimes: {
      skiErg: 240,
      sledPush: 180,
      sledPull: 120,
      burpeeBroadJump: 150,
      rowing: 200,
      farmersCarry: 130,
      lunges: 160,
      wallBalls: 180,
    },
    ...overrides,
  };
}

function makeHyresultProfile(overrides?: Partial<HyresultAthleteProfile>): HyresultAthleteProfile {
  return {
    name: 'Test Athlete',
    slug: 'test-athlete',
    url: 'https://hyresult.com/athletes/test-athlete',
    nationality: 'USA',
    races: 10,
    divisions: 3,
    seasons: 2,
    partners: 1,
    personalBests: [
      {
        division: 'HYROX PRO Men',
        gender: 'Men',
        timeSeconds: 3600,
        formattedTime: '1:00:00',
        location: 'Chicago',
        year: 2025,
        rank: 5,
        resultUrl: 'https://hyresult.com/results/123',
      },
    ],
    splitStats: [],
    recentRaces: [],
    bestOpenPbSeconds: 3900,
    bestProPbSeconds: 3600,
    ...overrides,
  };
}

describe('loadStoredProfile', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns null when no profile stored', () => {
    expect(loadStoredProfile()).toBeNull();
  });

  it('loads a stored user profile', () => {
    const profile = makeUserProfile();
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));

    const loaded = loadStoredProfile();
    expect(loaded).not.toBeNull();
    expect(loaded!.gender).toBe('male');
    expect(loaded!.hyroxOpenPB).toBe(3900);
  });

  it('returns null for corrupted JSON', () => {
    localStorage.setItem(PROFILE_STORAGE_KEY, 'not-json');
    expect(loadStoredProfile()).toBeNull();
  });

  it('normalizes arrays in hyresultProfile', () => {
    const profile = makeUserProfile({
      hyresultProfile: {
        ...makeHyresultProfile(),
        personalBests: undefined as unknown as [],
        splitStats: undefined as unknown as [],
        recentRaces: undefined as unknown as [],
        knownPartners: undefined as unknown as [],
      },
    });
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));

    const loaded = loadStoredProfile();
    expect(loaded!.hyresultProfile).toBeDefined();
    expect(loaded!.hyresultProfile!.personalBests).toEqual([]);
    expect(loaded!.hyresultProfile!.splitStats).toEqual([]);
    expect(loaded!.hyresultProfile!.recentRaces).toEqual([]);
    expect(loaded!.hyresultProfile!.knownPartners).toEqual([]);
  });

  it('preserves profile without hyresultProfile', () => {
    const profile = makeUserProfile();
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));

    const loaded = loadStoredProfile();
    expect(loaded!.hyresultProfile).toBeUndefined();
    expect(loaded!.gender).toBe('male');
  });

  it('normalizes sourceUrls to filter out non-strings', () => {
    const profile = makeUserProfile({
      hyresultProfile: {
        ...makeHyresultProfile(),
        sourceUrls: ['https://a.com', 123, null, 'https://b.com'] as unknown as string[],
      },
    });
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));

    const loaded = loadStoredProfile();
    const urls = loaded!.hyresultProfile!.sourceUrls;
    expect(urls).toEqual(['https://a.com', 'https://b.com']);
  });
});

describe('saveStoredProfile', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('saves profile to localStorage', () => {
    const profile = makeUserProfile();
    saveStoredProfile(profile);

    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw!);
    expect(parsed.gender).toBe('male');
  });

  it('dispatches profile-updated event', () => {
    const handler = vi.fn();
    window.addEventListener(PROFILE_UPDATED_EVENT, handler);

    saveStoredProfile(makeUserProfile());
    expect(handler).toHaveBeenCalledTimes(1);

    window.removeEventListener(PROFILE_UPDATED_EVENT, handler);
  });

  it('normalizes arrays before saving', () => {
    const profile = makeUserProfile({
      hyresultProfile: {
        ...makeHyresultProfile(),
        personalBests: undefined as unknown as [],
        splitStats: undefined as unknown as [],
      },
    });
    saveStoredProfile(profile);

    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    const parsed = JSON.parse(raw!);
    expect(parsed.hyresultProfile.personalBests).toEqual([]);
    expect(parsed.hyresultProfile.splitStats).toEqual([]);
  });
});

describe('loadStoredHyresultLookupProfile', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns null when no lookup profile stored', () => {
    expect(loadStoredHyresultLookupProfile()).toBeNull();
  });

  it('loads a stored lookup profile', () => {
    const profile = makeHyresultProfile();
    localStorage.setItem(HYRESULT_LOOKUP_STORAGE_KEY, JSON.stringify(profile));

    const loaded = loadStoredHyresultLookupProfile();
    expect(loaded).not.toBeNull();
    expect(loaded!.name).toBe('Test Athlete');
    expect(loaded!.slug).toBe('test-athlete');
    expect(loaded!.nationality).toBe('USA');
  });

  it('returns null for corrupted JSON', () => {
    localStorage.setItem(HYRESULT_LOOKUP_STORAGE_KEY, 'not-json');
    expect(loadStoredHyresultLookupProfile()).toBeNull();
  });

  it('normalizes arrays in loaded profile', () => {
    const profile = {
      ...makeHyresultProfile(),
      personalBests: undefined,
      splitStats: undefined,
      recentRaces: undefined,
      knownPartners: undefined,
    };
    localStorage.setItem(HYRESULT_LOOKUP_STORAGE_KEY, JSON.stringify(profile));

    const loaded = loadStoredHyresultLookupProfile();
    expect(loaded!.personalBests).toEqual([]);
    expect(loaded!.splitStats).toEqual([]);
    expect(loaded!.recentRaces).toEqual([]);
    expect(loaded!.knownPartners).toEqual([]);
  });
});

describe('saveStoredHyresultLookupProfile', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('saves lookup profile to localStorage', () => {
    const profile = makeHyresultProfile();
    saveStoredHyresultLookupProfile(profile);

    const raw = localStorage.getItem(HYRESULT_LOOKUP_STORAGE_KEY);
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw!);
    expect(parsed.name).toBe('Test Athlete');
    expect(parsed.nationality).toBe('USA');
  });

  it('normalizes arrays before saving', () => {
    const profile = {
      ...makeHyresultProfile(),
      personalBests: undefined as unknown as [],
      recentRaces: undefined as unknown as [],
    };
    saveStoredHyresultLookupProfile(profile);

    const raw = localStorage.getItem(HYRESULT_LOOKUP_STORAGE_KEY);
    const parsed = JSON.parse(raw!);
    expect(parsed.personalBests).toEqual([]);
    expect(parsed.recentRaces).toEqual([]);
  });
});