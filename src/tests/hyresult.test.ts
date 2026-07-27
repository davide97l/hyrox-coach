/**
 * Tests for hyresult.ts — Athlete search, profiles, rankings, events, race tables
 * 
 * NOTE: These tests mock the Supabase Edge Function calls since the actual
 * scraping requires a live Supabase instance. The tests verify:
 * 1. All API functions are exported and callable with correct signatures
 * 2. Response parsing works correctly
 * 3. Caching logic works
 * 4. Error handling is correct
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock supabase client
const mockInvoke = vi.fn();
vi.mock('@/lib/supabaseClient', () => ({
  supabase: {
    functions: {
      invoke: (...args: unknown[]) => mockInvoke(...args),
    },
  },
}));

import {
  searchHyresultAthletes,
  fetchHyresultAthleteProfile,
  fetchHyresultRaceResultStats,
  fetchHyresultRankingOptions,
  fetchHyresultRankingTable,
  fetchHyresultEvents,
  fetchHyresultEventDetail,
  fetchHyresultRaceTable,
  fetchUpcomingHyresultEvents,
  readCachedHyresultAthleteProfile,
} from '@/lib/hyresult';

import type {
  HyresultAthleteCandidate,
  HyresultAthleteProfile,
  HyresultRankingDivisionOption,
  HyresultRankingTable,
  HyresultEventSummary,
  HyresultEventDetail,
  HyresultRaceTable,
} from '@/types';

// ---- Mock data factories ----

function makeCandidate(overrides?: Partial<HyresultAthleteCandidate>): HyresultAthleteCandidate {
  return {
    name: 'John Smith',
    slug: 'john-smith',
    url: 'https://hyresult.com/athletes/john-smith',
    nationality: 'USA',
    summary: 'HYROX PRO athlete',
    races: 15,
    divisions: 3,
    seasons: 4,
    partners: 2,
    ...overrides,
  };
}

function makeProfile(overrides?: Partial<HyresultAthleteProfile>): HyresultAthleteProfile {
  return {
    name: 'John Smith',
    slug: 'john-smith',
    url: 'https://hyresult.com/athletes/john-smith',
    nationality: 'USA',
    summary: 'HYROX PRO athlete, 15 races, 3 divisions',
    races: 15,
    divisions: 3,
    seasons: 4,
    partners: 2,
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

function makeEventSummary(overrides?: Partial<HyresultEventSummary>): HyresultEventSummary {
  return {
    slug: 'hyrox-chicago-2025',
    name: 'HYROX Chicago 2025',
    url: 'https://hyresult.com/events/hyrox-chicago-2025',
    dateLabel: 'Nov 15, 2025',
    country: 'United States',
    location: 'Chicago',
    flagCode: 'us',
    status: 'in 111 days',
    ...overrides,
  };
}

function makeRankingOption(overrides?: Partial<HyresultRankingDivisionOption>): HyresultRankingDivisionOption {
  return {
    slug: 'hyrox-pro-men',
    division: 'HYROX PRO',
    gender: 'men',
    label: 'HYROX PRO Men',
    url: 'https://hyresult.com/rankings/hyrox-pro-men',
    ...overrides,
  };
}

function makeRankingTable(overrides?: Partial<HyresultRankingTable>): HyresultRankingTable {
  return {
    slug: 'hyrox-pro-men',
    division: 'HYROX PRO',
    gender: 'men',
    label: 'HYROX PRO Men',
    url: 'https://hyresult.com/rankings/hyrox-pro-men',
    entries: [
      {
        rank: 1,
        athleteName: 'John Smith',
        athleteUrl: 'https://hyresult.com/athletes/john-smith',
        formattedTime: '0:55:30',
        timeSeconds: 3330,
      },
    ],
    updatedAt: '2025-07-01',
    ...overrides,
  };
}

function makeEventDetail(overrides?: Partial<HyresultEventDetail>): HyresultEventDetail {
  return {
    slug: 'hyrox-chicago-2025',
    name: 'HYROX Chicago 2025',
    url: 'https://hyresult.com/events/hyrox-chicago-2025',
    dateLabel: 'Nov 15, 2025',
    country: 'United States',
    location: 'Chicago',
    flagCode: 'us',
    divisions: [
      {
        key: 'hyrox-pro-men',
        label: 'HYROX PRO Men',
        starterUrl: 'https://hyresult.com/events/hyrox-chicago-2025/hyrox-pro-men/starters',
        starterCount: 50,
        resultCount: 0,
      },
    ],
    ...overrides,
  };
}

function makeRaceTable(overrides?: Partial<HyresultRaceTable>): HyresultRaceTable {
  return {
    kind: 'results',
    url: 'https://hyresult.com/events/hyrox-chicago-2025/hyrox-pro-men/results',
    entries: [
      {
        rank: 1,
        athleteName: 'John Smith',
        athleteUrl: 'https://hyresult.com/athletes/john-smith',
        formattedTime: '0:55:30',
        timeSeconds: 3330,
      },
    ],
    updatedAt: '2025-07-01',
    sortMode: 'actual',
    ...overrides,
  };
}

describe('searchHyresultAthletes', () => {
  beforeEach(() => {
    mockInvoke.mockReset();
  });

  it('returns candidates from successful response', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: { candidates: [makeCandidate()] },
      error: null,
    });

    const results = await searchHyresultAthletes('John Smith');
    expect(results).toHaveLength(1);
    expect(results[0].name).toBe('John Smith');
    expect(results[0].slug).toBe('john-smith');
  });

  it('returns empty array when no candidates', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: { candidates: [] },
      error: null,
    });

    const results = await searchHyresultAthletes('Nobody');
    expect(results).toHaveLength(0);
  });

  it('returns empty array when candidates field missing', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: {},
      error: null,
    });

    const results = await searchHyresultAthletes('Nobody');
    expect(results).toHaveLength(0);
  });

  it('throws on supabase error', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: null,
      error: { message: 'Network error' },
    });

    await expect(searchHyresultAthletes('Test')).rejects.toThrow();
  });
});

describe('fetchHyresultAthleteProfile', () => {
  beforeEach(() => {
    mockInvoke.mockReset();
    localStorage.clear();
  });

  it('fetches and returns athlete profile', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: { profile: makeProfile() },
      error: null,
    });

    const profile = await fetchHyresultAthleteProfile('https://hyresult.com/athletes/john-smith');
    expect(profile.name).toBe('John Smith');
    expect(profile.slug).toBe('john-smith');
  });

  it('throws when profile missing from response', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: {},
      error: null,
    });

    await expect(
      fetchHyresultAthleteProfile('https://hyresult.com/athletes/john-smith')
    ).rejects.toThrow('Athlete profile missing from response');
  });

  it('uses cache on second call within TTL', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: { profile: makeProfile() },
      error: null,
    });

    const url = 'https://hyresult.com/athletes/john-smith';

    // First call
    const profile1 = await fetchHyresultAthleteProfile(url);
    expect(mockInvoke).toHaveBeenCalledTimes(1);

    // Second call should use cache
    const profile2 = await fetchHyresultAthleteProfile(url);
    expect(mockInvoke).toHaveBeenCalledTimes(1); // still 1, no new call
    expect(profile2.name).toBe(profile1.name);
  });

  it('bypasses cache with forceRefresh', async () => {
    mockInvoke.mockResolvedValue({
      data: { profile: makeProfile() },
      error: null,
    });

    const url = 'https://hyresult.com/athletes/john-smith';

    await fetchHyresultAthleteProfile(url);
    await fetchHyresultAthleteProfile(url, { forceRefresh: true });

    expect(mockInvoke).toHaveBeenCalledTimes(2);
  });
});

describe('fetchHyresultRaceResultStats', () => {
  beforeEach(() => {
    mockInvoke.mockReset();
  });

  it('fetches race result stats', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: {
        resultStats: {
          metricStats: { total: { time: 3600, rank: 5 } },
          stationStats: {},
        },
      },
      error: null,
    });

    const stats = await fetchHyresultRaceResultStats('idp-123');
    expect(stats.metricStats.total).toBeDefined();
    expect(stats.metricStats.total!.time).toBe(3600);
  });

  it('returns empty stats when field missing', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: {},
      error: null,
    });

    const stats = await fetchHyresultRaceResultStats('idp-123');
    expect(stats.metricStats).toEqual({});
    expect(stats.stationStats).toEqual({});
  });
});

describe('fetchHyresultRankingOptions', () => {
  beforeEach(() => {
    mockInvoke.mockReset();
  });

  it('returns ranking division options', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: {
        rankingOptions: [
          makeRankingOption({ slug: 'hyrox-pro-men', label: 'HYROX PRO Men' }),
          makeRankingOption({ slug: 'hyrox-open-women', label: 'HYROX Open Women', gender: 'women' }),
        ],
      },
      error: null,
    });

    const options = await fetchHyresultRankingOptions();
    expect(options).toHaveLength(2);
    expect(options[0].slug).toBe('hyrox-pro-men');
    expect(options[1].gender).toBe('women');
  });

  it('returns empty array when no options', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: {},
      error: null,
    });

    const options = await fetchHyresultRankingOptions();
    expect(options).toHaveLength(0);
  });
});

describe('fetchHyresultRankingTable', () => {
  beforeEach(() => {
    mockInvoke.mockReset();
  });

  it('returns ranking table', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: { ranking: makeRankingTable() },
      error: null,
    });

    const table = await fetchHyresultRankingTable('hyrox-pro-men');
    expect(table.slug).toBe('hyrox-pro-men');
    expect(table.entries).toHaveLength(1);
    expect(table.entries[0].rank).toBe(1);
  });

  it('throws when ranking missing', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: {},
      error: null,
    });

    await expect(fetchHyresultRankingTable('invalid')).rejects.toThrow('Ranking data missing from response');
  });
});

describe('fetchHyresultEvents', () => {
  beforeEach(() => {
    mockInvoke.mockReset();
  });

  it('returns events for a given month', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: { events: [makeEventSummary()] },
      error: null,
    });

    const events = await fetchHyresultEvents(2025, 11);
    expect(events).toHaveLength(1);
    expect(events[0].slug).toBe('hyrox-chicago-2025');
    expect(events[0].status).toBe('in 111 days');
  });

  it('returns empty array when no events', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: {},
      error: null,
    });

    const events = await fetchHyresultEvents(2020, 1);
    expect(events).toHaveLength(0);
  });
});

describe('fetchHyresultEventDetail', () => {
  beforeEach(() => {
    mockInvoke.mockReset();
  });

  it('returns event detail with divisions', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: { event: makeEventDetail() },
      error: null,
    });

    const event = await fetchHyresultEventDetail('hyrox-chicago-2025');
    expect(event.slug).toBe('hyrox-chicago-2025');
    expect(event.divisions).toHaveLength(1);
    expect(event.divisions[0].starterCount).toBe(50);
  });

  it('throws when event missing', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: {},
      error: null,
    });

    await expect(fetchHyresultEventDetail('invalid')).rejects.toThrow('Race data missing from response');
  });
});

describe('fetchHyresultRaceTable', () => {
  beforeEach(() => {
    mockInvoke.mockReset();
  });

  it('returns race table results', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: { table: makeRaceTable() },
      error: null,
    });

    const table = await fetchHyresultRaceTable(
      'https://hyresult.com/events/hyrox-chicago-2025/hyrox-pro-men/results',
      'results',
      'actual',
      1
    );
    expect(table.kind).toBe('results');
    expect(table.entries).toHaveLength(1);
    expect(table.sortMode).toBe('actual');
  });

  it('returns starters table', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: {
        table: makeRaceTable({ kind: 'starters', sortMode: 'pb' }),
      },
      error: null,
    });

    const table = await fetchHyresultRaceTable(
      'https://hyresult.com/events/hyrox-chicago-2025/hyrox-pro-men/starters',
      'starters',
      'pb',
      1
    );
    expect(table.kind).toBe('starters');
    expect(table.sortMode).toBe('pb');
  });

  it('throws when table missing', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: {},
      error: null,
    });

    await expect(
      fetchHyresultRaceTable('url', 'results', 'actual', 1)
    ).rejects.toThrow('Race table missing from response');
  });
});

describe('fetchUpcomingHyresultEvents', () => {
  beforeEach(() => {
    mockInvoke.mockReset();
    localStorage.clear();
  });

  it('fetches events for next 12 months and deduplicates', async () => {
    // Mock 12 monthly calls
    for (let i = 0; i < 12; i++) {
      mockInvoke.mockResolvedValueOnce({
        data: { events: [] },
        error: null,
      });
    }

    const events = await fetchUpcomingHyresultEvents();
    expect(events).toEqual([]);
    // 12 months × 1 call each = 12 calls
    expect(mockInvoke).toHaveBeenCalledTimes(12);
  });

  it('uses cached results on second call', async () => {
    // First call: 12 monthly fetches
    for (let i = 0; i < 12; i++) {
      mockInvoke.mockResolvedValueOnce({
        data: { events: [makeEventSummary({ slug: `event-${i}` })] },
        error: null,
      });
    }

    const events1 = await fetchUpcomingHyresultEvents();
    expect(events1).toHaveLength(12);
    expect(mockInvoke).toHaveBeenCalledTimes(12);

    // Second call should use cache — no new calls
    const events2 = await fetchUpcomingHyresultEvents();
    expect(events2).toHaveLength(12);
    expect(mockInvoke).toHaveBeenCalledTimes(12); // still 12
  });
});

describe('readCachedHyresultAthleteProfile', () => {
  it('returns null when no cache', () => {
    const result = readCachedHyresultAthleteProfile('https://test.com/profile');
    expect(result).toBeNull();
  });
});