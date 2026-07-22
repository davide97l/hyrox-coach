import {
  HyresultAthleteCandidate,
  HyresultAthleteProfile,
  HyresultEventDetail,
  HyresultEventSummary,
  HyresultRankingDivisionOption,
  HyresultRankingTable,
  HyresultRaceSortMode,
  HyresultRaceTable,
  HyresultRaceTableKind,
} from '@/types';
import { supabase } from '@/lib/supabaseClient';

const ATHLETE_PROFILE_CACHE_PREFIX = 'hyresult-athlete-profile-cache-v2';
const ATHLETE_PROFILE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

type HyresultRequestBody = {
  name?: string;
  url?: string;
  idp?: string;
  rankingMode?: 'overview' | 'detail';
  rankingSlug?: string;
  raceMode?: 'events' | 'eventDetail' | 'table';
  year?: number;
  month?: number;
  eventSlug?: string;
  tableKind?: HyresultRaceTableKind;
  tableUrl?: string;
  sortMode?: HyresultRaceSortMode;
  page?: number;
};

function parseFunctionErrorText(text: string): string {
  if (!text) return '';

  try {
    const parsed = JSON.parse(text) as { error?: string };
    return parsed.error || text;
  } catch {
    return text;
  }
}

async function request<T>(body: HyresultRequestBody): Promise<T> {
  const { data, error } = await supabase.functions.invoke('hyresult-athlete', { body });

  if (error) {
    const maybeContext = (error as { context?: Response }).context;
    const text = maybeContext ? await maybeContext.text().catch(() => '') : '';
    throw new Error(parseFunctionErrorText(text) || error.message || 'Hyresult lookup failed');
  }

  return data as T;
}

function athleteProfileCacheKey(url: string): string {
  return `${ATHLETE_PROFILE_CACHE_PREFIX}:${encodeURIComponent(url)}`;
}

export function readCachedHyresultAthleteProfile(url: string): HyresultAthleteProfile | null {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem(athleteProfileCacheKey(url));
    if (!raw) return null;

    const cached = JSON.parse(raw) as { cachedAt?: number; profile?: HyresultAthleteProfile };
    if (!cached.cachedAt || !cached.profile || Date.now() - cached.cachedAt > ATHLETE_PROFILE_CACHE_TTL_MS) return null;
    return cached.profile;
  } catch {
    return null;
  }
}

function writeAthleteProfileCache(url: string, profile: HyresultAthleteProfile) {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.setItem(athleteProfileCacheKey(url), JSON.stringify({
      cachedAt: Date.now(),
      profile,
    }));
  } catch {
    // Cached athlete details are an optimization; live lookup should still work.
  }
}

export async function searchHyresultAthletes(name: string): Promise<HyresultAthleteCandidate[]> {
  const payload = await request<{ candidates?: HyresultAthleteCandidate[] }>({ name });

  return payload.candidates ?? [];
}

export async function fetchHyresultAthleteProfile(url: string, options: { forceRefresh?: boolean } = {}): Promise<HyresultAthleteProfile> {
  if (!options.forceRefresh) {
    const cachedProfile = readCachedHyresultAthleteProfile(url);
    if (cachedProfile) return cachedProfile;
  }

  const payload = await request<{ profile?: HyresultAthleteProfile }>({ url });

  if (!payload.profile) {
    throw new Error('Athlete profile missing from response');
  }

  writeAthleteProfileCache(url, payload.profile);
  return payload.profile;
}

export type HyresultMetricStat = {
  time?: number;
  rank?: number;
  n_total?: number;
  topPercent?: number;
};

export type HyresultRaceResultStats = {
  metricStats: {
    total?: HyresultMetricStat;
    runs?: HyresultMetricStat;
    workouts?: HyresultMetricStat;
    roxzone?: HyresultMetricStat;
  };
  stationStats: {
    w1?: HyresultMetricStat;
    w2?: HyresultMetricStat;
    w3?: HyresultMetricStat;
    w4?: HyresultMetricStat;
    w5?: HyresultMetricStat;
    w6?: HyresultMetricStat;
    w7?: HyresultMetricStat;
    w8?: HyresultMetricStat;
  };
};

export async function fetchHyresultRaceResultStats(idp: string): Promise<HyresultRaceResultStats> {
  const payload = await request<{ resultStats?: HyresultRaceResultStats }>({ idp });
  return payload.resultStats ?? { metricStats: {}, stationStats: {} };
}

export async function fetchHyresultRankingOptions(): Promise<HyresultRankingDivisionOption[]> {
  const payload = await request<{ rankingOptions?: HyresultRankingDivisionOption[] }>({ rankingMode: 'overview' });
  return payload.rankingOptions ?? [];
}

export async function fetchHyresultRankingTable(rankingSlug: string): Promise<HyresultRankingTable> {
  const payload = await request<{ ranking?: HyresultRankingTable }>({ rankingMode: 'detail', rankingSlug });

  if (!payload.ranking) {
    throw new Error('Ranking data missing from response');
  }

  return payload.ranking;
}

export async function fetchHyresultEvents(year: number, month: number): Promise<HyresultEventSummary[]> {
  const payload = await request<{ events?: HyresultEventSummary[] }>({ raceMode: 'events', year, month });
  return payload.events ?? [];
}

export async function fetchHyresultEventDetail(eventSlug: string): Promise<HyresultEventDetail> {
  const payload = await request<{ event?: HyresultEventDetail }>({ raceMode: 'eventDetail', eventSlug });

  if (!payload.event) {
    throw new Error('Race data missing from response');
  }

  return payload.event;
}

export async function fetchHyresultRaceTable(
  tableUrl: string,
  tableKind: HyresultRaceTableKind,
  sortMode: HyresultRaceSortMode,
  page = 1,
): Promise<HyresultRaceTable> {
  const payload = await request<{ table?: HyresultRaceTable }>({
    raceMode: 'table',
    tableUrl,
    tableKind,
    sortMode,
    page,
  });

  if (!payload.table) {
    throw new Error('Race table missing from response');
  }

  return payload.table;
}

const UPCOMING_EVENTS_CACHE_KEY = 'hyresult-upcoming-events-v1';
const UPCOMING_EVENTS_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

interface CachedUpcomingEvents {
  cachedAt: number;
  events: HyresultEventSummary[];
}

function readCachedUpcomingEvents(): HyresultEventSummary[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(UPCOMING_EVENTS_CACHE_KEY);
    if (!raw) return null;
    const cached = JSON.parse(raw) as CachedUpcomingEvents;
    if (!cached.cachedAt || !Array.isArray(cached.events)) return null;
    if (Date.now() - cached.cachedAt > UPCOMING_EVENTS_CACHE_TTL_MS) return null;
    return cached.events;
  } catch {
    return null;
  }
}

function writeCachedUpcomingEvents(events: HyresultEventSummary[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(UPCOMING_EVENTS_CACHE_KEY, JSON.stringify({ cachedAt: Date.now(), events }));
  } catch { /* cache write failure is non-critical */ }
}

/**
 * Fetches all upcoming Hyrox events for the next 12 months.
 * Uses a 24-hour localStorage cache to avoid excessive API calls.
 * Returns events sorted by proximity (nearest first), deduplicated by slug.
 * Only includes future events (today onwards).
 */
export async function fetchUpcomingHyresultEvents(): Promise<HyresultEventSummary[]> {
  // Return cached if fresh enough
  const cached = readCachedUpcomingEvents();
  if (cached) return cached;

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  const monthPairs: { year: number; month: number }[] = [];
  for (let offset = 0; offset < 12; offset++) {
    const d = new Date(currentYear, currentMonth - 1 + offset, 1);
    monthPairs.push({ year: d.getFullYear(), month: d.getMonth() + 1 });
  }

  const results = await Promise.allSettled(
    monthPairs.map(({ year, month }) => fetchHyresultEvents(year, month))
  );

  const seen = new Set<string>();
  const allEvents: HyresultEventSummary[] = [];

  for (const result of results) {
    if (result.status !== 'fulfilled') continue;
    for (const event of result.value) {
      if (!seen.has(event.slug)) {
        seen.add(event.slug);
        allEvents.push(event);
      }
    }
  }

  // Filter to only future events
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const futureEvents = allEvents
    .filter((event) => {
      const status = (event.status ?? '').toLowerCase().trim();
      // Keep live, today, tomorrow, and "in X days" events
      if (event.isLive) return true;
      if (status === 'today' || status === 'tomorrow') return true;
      if (/^in\s+\d+\s+days?$/.test(status)) return true;
      // Skip events with past indicators
      if (status.includes('ago') || status.includes('over') || status === 'yesterday') return false;
      // If no status, try to parse date label
      if (!status && event.dateLabel) {
        // If dateLabel looks like a past date (contains "ago" or "over"), skip
        const lower = event.dateLabel.toLowerCase();
        if (lower.includes('ago') || lower.includes('over')) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.isLive && !b.isLive) return -1;
      if (!a.isLive && b.isLive) return 1;
      // Sort "today" before "tomorrow" before "in X days"
      const aStatus = (a.status ?? '').toLowerCase().trim();
      const bStatus = (b.status ?? '').toLowerCase().trim();
      if (aStatus === 'today' && bStatus !== 'today') return -1;
      if (aStatus !== 'today' && bStatus === 'today') return 1;
      if (aStatus === 'tomorrow' && bStatus !== 'tomorrow') return -1;
      if (aStatus !== 'tomorrow' && bStatus === 'tomorrow') return 1;
      return (a.dateLabel ?? '').localeCompare(b.dateLabel ?? '');
    });

  writeCachedUpcomingEvents(futureEvents);
  return futureEvents;
}
