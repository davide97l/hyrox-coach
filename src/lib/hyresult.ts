import {
  HyresultAthleteCandidate,
  HyresultAthleteProfile,
  HyresultRankingDivisionOption,
  HyresultRankingTable,
} from '@/types';
import { supabase } from '@/lib/supabaseClient';

type HyresultRequestBody = {
  name?: string;
  url?: string;
  idp?: string;
  rankingMode?: 'overview' | 'detail';
  rankingSlug?: string;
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

export async function searchHyresultAthletes(name: string): Promise<HyresultAthleteCandidate[]> {
  const payload = await request<{ candidates?: HyresultAthleteCandidate[] }>({ name });

  return payload.candidates ?? [];
}

export async function fetchHyresultAthleteProfile(url: string): Promise<HyresultAthleteProfile> {
  const payload = await request<{ profile?: HyresultAthleteProfile }>({ url });

  if (!payload.profile) {
    throw new Error('Athlete profile missing from response');
  }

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