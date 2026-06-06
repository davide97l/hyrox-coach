import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CloudOff,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Trophy,
  UserRoundSearch,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  XAxis,
  YAxis,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { BottomNav, TabType } from '@/components/BottomNav';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useLanguage } from '@/contexts/LanguageContext';
import { HyresultAthleteCandidate, HyresultAthleteProfile, HyresultRaceResult, UserProfile } from '@/types';
import {
  fetchHyresultAthleteProfile,
  fetchHyresultRaceResultStats,
  HyresultMetricStat,
  HyresultRaceResultStats,
  readCachedHyresultAthleteProfile,
  searchHyresultAthletes,
} from '@/lib/hyresult';
import { formatHyresultNationality } from '@/lib/hyresultFlags';
import { translateHyresultLocationText } from '@/lib/hyresultLocations';
import { getPrioritizedHyresultStationTimes } from '@/lib/hyresultStationImport';
import {
  loadStoredHyresultLookupProfile,
  loadStoredProfile,
  saveStoredHyresultLookupProfile,
  saveStoredProfile,
} from '@/lib/profileStorage';

type StatsSubpage = 'races' | 'personal-bests' | 'timings';
type TranslateFn = (key: string, params?: Record<string, string | number>) => string;

type SuccessMessage = {
  kind: 'results' | 'import';
  title: string;
  description: string;
};

type HyresultAthletePageProps = {
  standaloneAthleteUrl?: string;
  standaloneAthleteName?: string;
  standaloneAthleteNationality?: string;
  standaloneReturnTo?: string;
};

type DivisionFilterOption = {
  value: string;
  label: string;
  count: number;
};

const REQUEST_FAILED_MARKER = '__results_request_failed__';

const splitOrder: Array<{ key: keyof HyresultRaceResult; labelKey: string }> = [
  { key: 't_r1', labelKey: 'results.split.run1' },
  { key: 't_w1', labelKey: 'form.station.skiErg' },
  { key: 't_r2', labelKey: 'results.split.run2' },
  { key: 't_w2', labelKey: 'form.station.sledPush' },
  { key: 't_r3', labelKey: 'results.split.run3' },
  { key: 't_w3', labelKey: 'form.station.sledPull' },
  { key: 't_r4', labelKey: 'results.split.run4' },
  { key: 't_w4', labelKey: 'form.station.burpeeBroadJump' },
  { key: 't_r5', labelKey: 'results.split.run5' },
  { key: 't_w5', labelKey: 'form.station.rowing' },
  { key: 't_r6', labelKey: 'results.split.run6' },
  { key: 't_w6', labelKey: 'form.station.farmersCarry' },
  { key: 't_r7', labelKey: 'results.split.run7' },
  { key: 't_w7', labelKey: 'results.station.sandbagLunges' },
  { key: 't_r8', labelKey: 'results.split.run8' },
  { key: 't_w8', labelKey: 'form.station.wallBalls' },
];

function formatSeconds(value?: number): string {
  if (typeof value !== 'number' || value <= 0) return '—';
  const roundedValue = Math.round(value);
  const hours = Math.floor(roundedValue / 3600);
  const minutes = Math.floor((roundedValue % 3600) / 60);
  const seconds = roundedValue % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }

  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function formatSecondsDecimal(value?: number): string {
  if (typeof value !== 'number' || value <= 0) return '—';
  const minutes = Math.floor(value / 60);
  const secs = value % 60;
  if (Number.isInteger(secs)) {
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  }
  const secStr = secs.toFixed(2).padStart(5, '0');
  return `${minutes}:${secStr}`;
}

function buildRaceSubtitle(profile: HyresultAthleteCandidate, t: TranslateFn): string {
  const parts = [
    t('results.subtitle.races', { n: profile.races }),
    t('results.subtitle.divisions', { n: profile.divisions }),
    t('results.subtitle.seasons', { n: profile.seasons }),
  ];

  if (profile.partners > 0) {
    parts.push(t('results.subtitle.partners', { n: profile.partners }));
  }

  return parts.join(' • ');
}

function formatDate(value: string | null | undefined, language: 'en' | 'zh', t: TranslateFn): string {
  if (!value) return t('results.unknownDate');
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(language === 'zh' ? 'zh-CN' : undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function translateResultsSourceText(value: string | null | undefined, language: 'en' | 'zh', t: TranslateFn): string {
  const text = `${value ?? ''}`.trim();
  if (!text || language !== 'zh') return text;

  return [
    [/\bHYROX ELITE\b/gi, t('results.source.hyroxElite')],
    [/\bHYROX TEAM RELAY\b/gi, t('results.source.hyroxTeamRelay')],
    [/\bHYROX ADAPTIVE\b/gi, t('results.source.hyroxAdaptive')],
    [/\bTEAM RELAY\b/gi, t('results.source.teamRelay')],
    [/\bHYROX DOUBLES\b/gi, t('results.source.hyroxDoubles')],
    [/\bDOUBLES\b/gi, t('results.source.doubles')],
    [/\bWOMEN\b/gi, t('results.source.women')],
    [/\bFEMALE\b/gi, t('results.source.women')],
    [/\bMEN\b/gi, t('results.source.men')],
    [/\bMALE\b/gi, t('results.source.men')],
    [/\bMIXED\b/gi, t('results.source.mixed')],
    [/\bELITE\b/gi, t('results.source.elite')],
    [/\bADAPTIVE\b/gi, t('results.source.adaptive')],
    [/\bPRO\b/gi, t('results.source.pro')],
    [/\bOPEN\b/gi, t('results.source.open')],
  ].reduce((current, [pattern, replacement]) => current.replace(pattern, replacement), text)
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function categoryLabel(race: HyresultRaceResult, language: 'en' | 'zh', t: TranslateFn): string {
  return translateResultsSourceText(race.gender, language, t) || t('results.unknownCategory');
}

function buildRaceCategoryLine(race: HyresultRaceResult, language: 'en' | 'zh', t: TranslateFn): string {
  const division = `${race.division ?? ''}`.trim();
  const gender = `${race.gender ?? ''}`.trim();
  const agegroup = `${race.agegroup ?? ''}`.trim();

  const segments: string[] = [];

  if (division && division.toUpperCase() !== 'HYROX') {
    segments.push(translateResultsSourceText(division.replace(/^HYROX\s+/i, '').trim(), language, t));
  }

  if (gender) {
    segments.push(translateResultsSourceText(gender, language, t));
  }

  if (agegroup) {
    segments.push(agegroup);
  }

  return segments.join(' ') || t('results.categoryUnavailable');
}

function normalizePersonName(value?: string | null): string {
  return `${value ?? ''}`.trim().toLowerCase();
}

function buildRacePartnerLine(race: HyresultRaceResult, athleteName?: string | null): string | null {
  if (`${race.division ?? ''}`.toUpperCase() === 'HYROX') {
    return null;
  }

  const athleteNames = new Set([
    normalizePersonName(athleteName),
    normalizePersonName(race.athlete_name),
  ].filter(Boolean));

  const partnerNames = `${race.name ?? ''}`
    .split(',')
    .map((name) => name.trim())
    .filter((name) => name.length > 0)
    .filter((name) => !athleteNames.has(normalizePersonName(name)));

  if (partnerNames.length === 0) {
    return null;
  }

  return `+ ${partnerNames.join(', ')}`;
}

function normalizeDivisionFilterValue(division?: string | null, gender?: string | null): string {
  const rawDivision = `${division ?? ''}`.trim().toUpperCase();
  const rawGender = `${gender ?? ''}`.trim().toUpperCase();

  const normalizedDivision = rawDivision
    .replace(/^HYROX\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalizedDivision || normalizedDivision === 'HYROX') {
    return rawGender || 'UNKNOWN';
  }

  return [normalizedDivision, rawGender].filter(Boolean).join(' ');
}

function buildDivisionFilterOptions(races: HyresultRaceResult[], language: 'en' | 'zh', t: TranslateFn): DivisionFilterOption[] {
  const options = new Map<string, DivisionFilterOption>();

  for (const race of races) {
    const value = normalizeDivisionFilterValue(race.division, race.gender);
    if (!value) continue;

    const existing = options.get(value);
    if (existing) {
      existing.count += 1;
      continue;
    }

    options.set(value, {
      value,
      label: translateResultsSourceText(value, language, t) || value,
      count: 1,
    });
  }

  return Array.from(options.values());
}

type RaceCategoryKey =
  | 'singleOpen'
  | 'singlePro'
  | 'doubleOpen'
  | 'doublePro'
  | 'doubleMixed'
  | 'relayMen'
  | 'relayWomen'
  | 'relayMixed';

type RankCard = {
  key: RaceCategoryKey;
  labelKey: string;
  value: number;
  count: number;
};

type RadarMetricPoint = {
  label: string;
  score: number;
};

type RadarTickProps = {
  x?: number;
  y?: number;
  payload?: {
    value?: string;
  };
};

type RaceStationTile = {
  key: string;
  label: string;
  time: number;
  pbTime?: number;
  avgTime?: number;
  rank?: number;
  sampleSize?: number;
  topPercent?: number;
};

const categoryLabels: Record<RaceCategoryKey, string> = {
  singleOpen: 'results.category.singleOpen',
  singlePro: 'results.category.singlePro',
  doubleOpen: 'results.category.doubleOpen',
  doublePro: 'results.category.doublePro',
  doubleMixed: 'results.category.doubleMixed',
  relayMen: 'results.category.relayMen',
  relayWomen: 'results.category.relayWomen',
  relayMixed: 'results.category.relayMixed',
};

const categoryChartColors: Record<RaceCategoryKey, string> = {
  singleOpen: '#f97316',
  singlePro: '#fb923c',
  doubleOpen: '#fdba74',
  doublePro: '#facc15',
  doubleMixed: '#84cc16',
  relayMen: '#06b6d4',
  relayWomen: '#3b82f6',
  relayMixed: '#a855f7',
};

function normalizeRaceCategory(race: Pick<HyresultRaceResult, 'division' | 'gender' | 'championship'>): RaceCategoryKey | null {
  const division = `${race.division ?? ''} ${race.championship ?? ''}`.toUpperCase();
  const gender = `${race.gender ?? ''}`.toUpperCase();

  if (division.includes('RELAY')) {
    if (gender.includes('MIXED')) return 'relayMixed';
    if (gender.includes('WOMEN') || gender.includes('FEMALE')) return 'relayWomen';
    if (gender.includes('MEN') || gender.includes('MALE')) return 'relayMen';
    return null;
  }

  if (division.includes('DOUBLES')) {
    if (gender.includes('MIXED')) return 'doubleMixed';
    if (division.includes('PRO')) return 'doublePro';
    return 'doubleOpen';
  }

  if (division.includes('HYROX PRO')) return 'singlePro';
  if (division.includes('HYROX')) return 'singleOpen';
  return null;
}

function buildRankCards(races: HyresultRaceResult[], rankKey: 'rank' | 'rank_ag'): RankCard[] {
  const grouped = new Map<RaceCategoryKey, number[]>();

  for (const race of races) {
    const category = normalizeRaceCategory(race);
    const value = race[rankKey];
    if (!category || typeof value !== 'number' || value <= 0) continue;

    const existing = grouped.get(category) ?? [];
    existing.push(value);
    grouped.set(category, existing);
  }

  return Array.from(grouped.entries())
    .map(([key, values]) => {
      const best = Math.min(...values);
      return {
        key,
        labelKey: categoryLabels[key],
        value: best,
        count: values.filter((value) => value === best).length,
      };
    })
    .sort((left, right) => left.value - right.value || left.labelKey.localeCompare(right.labelKey));
}

function buildSplitStatsFromRaces(races: HyresultRaceResult[], t: TranslateFn): Array<{ key: string; fastest?: number; average?: number }> {
  return splitOrder.map(({ key, labelKey }) => {
    const values = races
      .map((race) => readRaceMetric(race, key))
      .filter((value): value is number => typeof value === 'number' && value > 0);

    return {
      key: String(key),
      label: t(labelKey),
      fastest: values.length > 0 ? Math.min(...values) : undefined,
      average: values.length > 0 ? values.reduce((sum, value) => sum + value, 0) / values.length : undefined,
    };
  });
}

function formatRankValue(value: number): string {
  return value === 1 ? '1' : `#${value}`;
}

function splitRadarLabel(label?: string): string[] {
  if (!label) return [''];
  if (label.length <= 10 || !label.includes(' ')) return [label];

  const words = label.split(' ');
  if (words.length === 2) return words;

  const midpoint = Math.ceil(words.length / 2);
  return [words.slice(0, midpoint).join(' '), words.slice(midpoint).join(' ')];
}

function RadarAxisTick({ x = 0, y = 0, payload }: RadarTickProps) {
  const lines = splitRadarLabel(payload?.value);
  return (
    <text x={x} y={y} textAnchor="middle" fill="hsl(var(--foreground))" fontSize={12}>
      {lines.map((line, index) => (
        <tspan key={`${line}-${index}`} x={x} dy={index === 0 ? 0 : 14}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

function formatPercent(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0%';
  return `${value.toFixed(1).replace(/\.0$/, '')}%`;
}

function buildTrendDomain(values: number[]): [number, number] {
  if (values.length === 0) return [0, 60];

  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const spread = maxValue - minValue;
  const rawPadding = spread > 0 ? spread * 0.35 : Math.max(minValue * 0.02, 20);
  const paddedMin = Math.max(0, minValue - rawPadding);
  const paddedMax = maxValue + rawPadding;
  const paddedSpread = paddedMax - paddedMin;

  let step = 10;
  if (paddedSpread > 120) step = 15;
  if (paddedSpread > 240) step = 30;
  if (paddedSpread > 600) step = 60;

  return [
    Math.max(0, Math.floor(paddedMin / step) * step),
    Math.ceil(paddedMax / step) * step,
  ];
}

function readRaceMetric(race: HyresultRaceResult, key: keyof HyresultRaceResult): number | undefined {
  const value = race[key];
  return typeof value === 'number' && value > 0 ? value : undefined;
}

const stationDefs: Array<{ key: keyof HyresultRaceResult; labelKey: string }> = [
  { key: 't_w1', labelKey: 'results.station.skiErgCompact' },
  { key: 't_w2', labelKey: 'form.station.sledPush' },
  { key: 't_w3', labelKey: 'form.station.sledPull' },
  { key: 't_w4', labelKey: 'results.station.burpeeBroadJumpCompact' },
  { key: 't_w5', labelKey: 'form.station.rowing' },
  { key: 't_w6', labelKey: 'results.station.farmersCarryCompact' },
  { key: 't_w7', labelKey: 'results.station.sandbagLungesCompact' },
  { key: 't_w8', labelKey: 'form.station.wallBalls' },
];

function scoreVsPB(raceTime: number, pbTime: number): number {
  // 100 = matched PB; lower = slower relative to PB
  if (!pbTime || !raceTime) return 50;
  const ratio = pbTime / raceTime;
  return Math.min(100, Math.max(5, Math.round(ratio * 100)));
}

function buildRaceRadar(
  race: HyresultRaceResult,
  splitStats: Array<{ key: string; fastest?: number; average?: number }>,
  t: TranslateFn,
): RadarMetricPoint[] {
  const points: RadarMetricPoint[] = [];

  // Running: use t_ra if available, else sum individual run splits
  const runKeys: Array<keyof HyresultRaceResult> = ['t_r1', 't_r2', 't_r3', 't_r4', 't_r5', 't_r6', 't_r7', 't_r8'];
  const raceRunTotal = readRaceMetric(race, 't_ra')
    ?? runKeys.reduce((sum, k) => sum + (readRaceMetric(race, k) ?? 0), 0);
  const pbRunTotal = runKeys.reduce((sum, k) => {
    const stat = splitStats.find((s) => s.key === k);
    return sum + (stat?.fastest ?? 0);
  }, 0);
  if (raceRunTotal > 0 && pbRunTotal > 0) {
    points.push({ label: t('results.running'), score: scoreVsPB(raceRunTotal, pbRunTotal) });
  }

  for (const def of stationDefs) {
    const raceTime = readRaceMetric(race, def.key);
    const stat = splitStats.find((s) => s.key === String(def.key));
    if (raceTime && stat?.fastest) {
      points.push({
        label: def.key === 't_w7' ? t('results.station.sandbagLungesCompact') : t(def.labelKey),
        score: scoreVsPB(raceTime, stat.fastest),
      });
    }
  }

  return points;
}

function importProfileStats(baseProfile: UserProfile, hyresultProfile: HyresultAthleteProfile, name: string): UserProfile {
  const prioritizedStationTimes = getPrioritizedHyresultStationTimes(hyresultProfile);

  const nextProfile: UserProfile = {
    ...baseProfile,
    name: name.trim() || baseProfile.name,
    hyresultProfile,
    hyroxOpenPB: hyresultProfile.bestOpenPbSeconds ?? baseProfile.hyroxOpenPB,
    hyroxProPB: hyresultProfile.bestProPbSeconds ?? baseProfile.hyroxProPB,
    stationTimes: prioritizedStationTimes,
  };

  return nextProfile;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function normalizeHyresultProfile(profile?: HyresultAthleteProfile | null): HyresultAthleteProfile | null {
  if (!profile) return null;

  return {
    ...profile,
    personalBests: Array.isArray(profile.personalBests)
      ? profile.personalBests.filter((item): item is HyresultAthleteProfile['personalBests'][number] => (
        isRecord(item) && typeof item.formattedTime === 'string' && typeof item.division === 'string'
      ))
      : [],
    splitStats: Array.isArray(profile.splitStats)
      ? profile.splitStats.filter((item): item is HyresultAthleteProfile['splitStats'][number] => (
        isRecord(item) && typeof item.key === 'string' && typeof item.label === 'string'
      ))
      : [],
    recentRaces: Array.isArray(profile.recentRaces)
      ? profile.recentRaces.filter((item): item is HyresultAthleteProfile['recentRaces'][number] => (
        isRecord(item) && typeof item.idp === 'string'
      ))
      : [],
    knownPartners: Array.isArray(profile.knownPartners)
      ? profile.knownPartners.filter((item): item is string => typeof item === 'string')
      : [],
  };
}

function splitStoredName(fullName?: string): { firstName: string; lastName: string } {
  const normalized = fullName?.trim() ?? '';
  if (!normalized) return { firstName: '', lastName: '' };

  const parts = normalized.split(/\s+/);
  return {
    firstName: parts[0] ?? '',
    lastName: parts.slice(1).join(' '),
  };
}

function normalizeAthleteName(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function buildAthleteNameVariants(value: string): string[] {
  const normalized = normalizeAthleteName(value);
  if (!normalized) return [];

  const tokens = normalized.split(' ').filter(Boolean);
  const variants = new Set<string>([tokens.join(' ')]);
  if (tokens.length > 1) {
    variants.add(tokens.slice().reverse().join(' '));
  }

  return Array.from(variants);
}

function findUniqueExactCandidate(
  inputName: string,
  candidates: HyresultAthleteCandidate[],
): HyresultAthleteCandidate | undefined {
  const inputVariants = new Set(buildAthleteNameVariants(inputName));
  if (inputVariants.size === 0) return undefined;

  const matches = candidates.filter((candidate) => inputVariants.has(normalizeAthleteName(candidate.name)));
  return matches.length === 1 ? matches[0] : undefined;
}

function namesMatchByVariant(left: string, right: string): boolean {
  const leftVariants = new Set(buildAthleteNameVariants(left));
  if (leftVariants.size === 0) return false;

  return buildAthleteNameVariants(right).some((variant) => leftVariants.has(variant));
}

function getCandidateCanonicalNameKey(name: string): string {
  return normalizeAthleteName(name)
    .split(' ')
    .filter(Boolean)
    .sort()
    .join(' ');
}

function dedupeSwappedCandidates(candidates: HyresultAthleteCandidate[]): HyresultAthleteCandidate[] {
  const deduped = new Map<string, HyresultAthleteCandidate>();

  for (const candidate of candidates) {
    const key = getCandidateCanonicalNameKey(candidate.name) || normalizeAthleteName(candidate.url);
    const existing = deduped.get(key);
    if (!existing) {
      deduped.set(key, {
        ...candidate,
        sourceUrls: Array.from(new Set([...(candidate.sourceUrls ?? []), candidate.url])),
      });
      continue;
    }

    const existingScore = existing.races + existing.divisions + existing.seasons + existing.partners;
    const nextScore = candidate.races + candidate.divisions + candidate.seasons + candidate.partners;
    const mergedSourceUrls = Array.from(new Set([...(existing.sourceUrls ?? [existing.url]), ...(candidate.sourceUrls ?? []), candidate.url]));
    if (nextScore > existingScore) {
      deduped.set(key, {
        ...candidate,
        sourceUrls: mergedSourceUrls,
      });
    } else {
      deduped.set(key, {
        ...existing,
        sourceUrls: mergedSourceUrls,
      });
    }
  }

  return Array.from(deduped.values());
}

function mergeRecentRaces(profiles: HyresultAthleteProfile[]): HyresultRaceResult[] {
  const races = new Map<string, HyresultRaceResult>();

  for (const profile of profiles) {
    for (const race of profile.recentRaces) {
      if (!races.has(race.idp)) {
        races.set(race.idp, race);
      }
    }
  }

  return Array.from(races.values())
    .sort((left, right) => String(right.date_start ?? '').localeCompare(String(left.date_start ?? '')));
}

function mergePersonalBests(profiles: HyresultAthleteProfile[]): HyresultAthleteProfile['personalBests'] {
  const byDivision = new Map<string, HyresultAthleteProfile['personalBests'][number]>();

  for (const profile of profiles) {
    for (const pb of profile.personalBests) {
      const key = `${pb.division}__${pb.gender}`;
      const current = byDivision.get(key);
      if (!current || current.timeSeconds > pb.timeSeconds) {
        byDivision.set(key, pb);
      }
    }
  }

  return Array.from(byDivision.values()).sort((left, right) => left.timeSeconds - right.timeSeconds);
}

function mergeSplitStats(profiles: HyresultAthleteProfile[]): HyresultAthleteProfile['splitStats'] {
  const byKey = new Map<string, HyresultAthleteProfile['splitStats'][number]>();

  for (const profile of profiles) {
    for (const split of profile.splitStats) {
      const current = byKey.get(split.key);
      if (!current) {
        byKey.set(split.key, split);
        continue;
      }

      byKey.set(split.key, {
        key: split.key,
        label: current.label || split.label,
        kind: current.kind,
        fastest: [current.fastest, split.fastest].filter((value): value is number => typeof value === 'number').sort((left, right) => left - right)[0],
        average: [current.average, split.average].filter((value): value is number => typeof value === 'number').sort((left, right) => left - right)[0],
        slowest: [current.slowest, split.slowest].filter((value): value is number => typeof value === 'number').sort((left, right) => right - left)[0],
      });
    }
  }

  return Array.from(byKey.values());
}

function mergeKnownPartners(profiles: HyresultAthleteProfile[]): string[] | undefined {
  const partners = Array.from(new Set(profiles.flatMap((profile) => profile.knownPartners ?? []).filter(Boolean)));
  return partners.length > 0 ? partners : undefined;
}

function mergeAverageSoloStationSplits(profiles: HyresultAthleteProfile[]): Record<string, number> | undefined {
  const buckets = new Map<string, number[]>();

  for (const profile of profiles) {
    for (const [key, value] of Object.entries(profile.averageSoloStationSplits ?? {})) {
      const existing = buckets.get(key) ?? [];
      existing.push(value);
      buckets.set(key, existing);
    }
  }

  const merged = Object.fromEntries(
    Array.from(buckets.entries()).map(([key, values]) => [key, Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)]),
  );

  return Object.keys(merged).length > 0 ? merged : undefined;
}

function mergeAthleteProfiles(profiles: HyresultAthleteProfile[], preferredCandidate?: HyresultAthleteCandidate): HyresultAthleteProfile {
  const mergedRecentRaces = mergeRecentRaces(profiles);
  const sourceUrls = Array.from(new Set(profiles.flatMap((profile) => profile.sourceUrls ?? [profile.url])));
  const names = Array.from(new Set(profiles.map((profile) => profile.name).filter(Boolean)));
  const primaryProfile = preferredCandidate
    ? profiles.find((profile) => profile.url === preferredCandidate.url) ?? profiles[0]
    : profiles[0];

  return {
    ...primaryProfile,
    name: preferredCandidate?.name ?? primaryProfile.name,
    url: preferredCandidate?.url ?? primaryProfile.url,
    slug: preferredCandidate?.slug ?? primaryProfile.slug,
    sourceUrls,
    summary: [
      `${mergedRecentRaces.length} races`,
      `${new Set(mergedRecentRaces.map((race) => `${race.division}:${race.gender}`)).size} divisions`,
      `${new Set(mergedRecentRaces.map((race) => race.season).filter(Boolean)).size} seasons`,
      `${mergeKnownPartners(profiles)?.length ?? 0} partners`,
    ].join(' • '),
    races: mergedRecentRaces.length,
    divisions: new Set(mergedRecentRaces.map((race) => `${race.division}:${race.gender}`)).size,
    seasons: new Set(mergedRecentRaces.map((race) => race.season).filter(Boolean)).size,
    partners: mergeKnownPartners(profiles)?.length ?? 0,
    personalBests: mergePersonalBests(profiles),
    splitStats: mergeSplitStats(profiles),
    recentRaces: mergedRecentRaces,
    knownPartners: mergeKnownPartners(profiles),
    averageSoloStationSplits: mergeAverageSoloStationSplits(profiles),
    bestOpenPbSeconds: profiles.map((profile) => profile.bestOpenPbSeconds).filter((value): value is number => typeof value === 'number').sort((left, right) => left - right)[0],
    bestProPbSeconds: profiles.map((profile) => profile.bestProPbSeconds).filter((value): value is number => typeof value === 'number').sort((left, right) => left - right)[0],
  };
}

function buildStandaloneFallbackProfile(
  url: string,
  name?: string,
  nationality?: string,
): HyresultAthleteProfile | null {
  const profileName = `${name ?? ''}`.trim();
  if (!profileName) return null;

  return {
    name: profileName,
    slug: '',
    url,
    nationality: formatHyresultNationality(nationality),
    races: 0,
    divisions: 0,
    seasons: 0,
    partners: 0,
    personalBests: [],
    splitStats: [],
    recentRaces: [],
  };
}

async function retryHyresultRequest<T>(request: () => Promise<T>, attempts = 3): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await request();
    } catch (error) {
      lastError = error;
      if (attempt === attempts) break;
    }
  }

  throw lastError instanceof Error ? lastError : new Error(REQUEST_FAILED_MARKER);
}

function getResultsErrorMessage(error: unknown, fallbackKey: string, t: TranslateFn): string {
  if (error instanceof Error && error.message && error.message !== REQUEST_FAILED_MARKER) {
    return error.message;
  }

  return t(fallbackKey);
}

const HyresultAthletePage = ({
  standaloneAthleteUrl,
  standaloneAthleteName,
  standaloneAthleteNationality,
  standaloneReturnTo,
}: HyresultAthletePageProps = {}) => {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const isStandaloneAthlete = Boolean(standaloneAthleteUrl);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [checkedProfile, setCheckedProfile] = useState<HyresultAthleteProfile | null>(() => (
    standaloneAthleteUrl ? readCachedHyresultAthleteProfile(standaloneAthleteUrl) : loadStoredHyresultLookupProfile()
  ));
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [candidates, setCandidates] = useState<HyresultAthleteCandidate[]>([]);
  const [activeTab, setActiveTab] = useState<StatsSubpage>('races');
  const [divisionFilter, setDivisionFilter] = useState('all');
  const [selectedRace, setSelectedRace] = useState<HyresultRaceResult | null>(null);
  const [searching, setSearching] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<SuccessMessage | null>(null);
  const [isOffline, setIsOffline] = useState(() => !navigator.onLine);
  const [resultStats, setResultStats] = useState<HyresultRaceResultStats | null>(null);
  const [loadingResultStats, setLoadingResultStats] = useState(false);

  const selectedProfile = useMemo(
    () => normalizeHyresultProfile(checkedProfile) ?? normalizeHyresultProfile(profile?.hyresultProfile),
    [checkedProfile, profile?.hyresultProfile],
  );

  useEffect(() => {
    const storedProfile = loadStoredProfile();
    setProfile(storedProfile);

    if (standaloneAthleteUrl) {
      const cachedProfile = readCachedHyresultAthleteProfile(standaloneAthleteUrl);
      const fallbackProfile = cachedProfile ?? buildStandaloneFallbackProfile(standaloneAthleteUrl, standaloneAthleteName, standaloneAthleteNationality);
      setCheckedProfile(fallbackProfile);
      const storedName = splitStoredName(cachedProfile?.name ?? fallbackProfile?.name ?? standaloneAthleteName ?? storedProfile?.name);
      setFirstName(storedName.firstName);
      setLastName(storedName.lastName);
      return;
    }

    const storedLookupProfile = loadStoredHyresultLookupProfile();
    setCheckedProfile(storedLookupProfile);
    const storedName = splitStoredName(storedLookupProfile?.name ?? storedProfile?.hyresultProfile?.name ?? storedProfile?.name);
    setFirstName(storedName.firstName);
    setLastName(storedName.lastName);
  }, [standaloneAthleteName, standaloneAthleteNationality, standaloneAthleteUrl]);

  useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  useEffect(() => {
    if (!standaloneAthleteUrl) return;

    let cancelled = false;
    const cachedProfile = readCachedHyresultAthleteProfile(standaloneAthleteUrl);

    if (cachedProfile) {
      const normalizedProfile = normalizeHyresultProfile(cachedProfile) ?? cachedProfile;
      const storedName = splitStoredName(normalizedProfile.name);
      setCheckedProfile(normalizedProfile);
      setFirstName(storedName.firstName);
      setLastName(storedName.lastName);
      setLoadingProfile(false);
      setError(null);
      return () => {
        cancelled = true;
      };
    }

    if (isOffline) {
      setError(t('results.error.offlineLoad'));
      return () => {
        cancelled = true;
      };
    }

    setLoadingProfile(true);
    setSuccessMessage(null);
    setError(null);
    setCandidates([]);

    fetchHyresultAthleteProfile(standaloneAthleteUrl)
      .then((nextProfile) => {
        if (cancelled) return;
        const normalizedProfile = normalizeHyresultProfile(nextProfile) ?? nextProfile;
        const storedName = splitStoredName(normalizedProfile.name);
        setCheckedProfile(normalizedProfile);
        setFirstName(storedName.firstName);
        setLastName(storedName.lastName);
      })
      .catch((loadError) => {
        if (cancelled) return;
        const fallbackProfile = buildStandaloneFallbackProfile(standaloneAthleteUrl, standaloneAthleteName, standaloneAthleteNationality);
        if (fallbackProfile) {
          setCheckedProfile(fallbackProfile);
        }
        setError(getResultsErrorMessage(loadError, 'results.error.loadFailed', t));
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingProfile(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isOffline, standaloneAthleteName, standaloneAthleteNationality, standaloneAthleteUrl, t]);

  // Fetch field-wide result stats when a race modal opens
  useEffect(() => {
    if (!selectedRace) {
      setResultStats(null);
      return;
    }
    setResultStats(null);
    setLoadingResultStats(true);
    fetchHyresultRaceResultStats(selectedRace.idp)
      .then((stats) => setResultStats(stats))
      .catch(() => setResultStats({ metricStats: {} }))
      .finally(() => setLoadingResultStats(false));
  }, [selectedRace]);

  const divisionFilterOptions = useMemo(
    () => buildDivisionFilterOptions(selectedProfile?.recentRaces ?? [], language, t),
    [selectedProfile?.recentRaces, language, t],
  );

  const filteredRecentRaces = useMemo(() => {
    const races = selectedProfile?.recentRaces ?? [];
    if (divisionFilter === 'all') return races;

    return races.filter((race) => normalizeDivisionFilterValue(race.division, race.gender) === divisionFilter);
  }, [divisionFilter, selectedProfile?.recentRaces]);

  const filteredPersonalBests = useMemo(() => {
    const pbs = selectedProfile?.personalBests ?? [];
    if (divisionFilter === 'all') return pbs;

    return pbs.filter((pb) => normalizeDivisionFilterValue(pb.division, pb.gender) === divisionFilter);
  }, [divisionFilter, selectedProfile?.personalBests]);

  useEffect(() => {
    if (!selectedRace) return;
    if (divisionFilter === 'all') return;

    const matchesFilter = normalizeDivisionFilterValue(selectedRace.division, selectedRace.gender) === divisionFilter;
    if (!matchesFilter) {
      setSelectedRace(null);
    }
  }, [divisionFilter, selectedRace]);

  const timingRows = useMemo(() => {
    const splitSourceRaces = filteredRecentRaces;

    return splitOrder.map(({ key, labelKey }, index) => {
      const values = splitSourceRaces
        .map((race) => readRaceMetric(race, key))
        .filter((value): value is number => typeof value === 'number' && value > 0);

      return {
        key,
        index: Math.floor(index / 2) + 1,
        label: t(labelKey),
        kind: key.startsWith('t_r') ? 'run' : 'station',
        fastest: values.length > 0 ? Math.min(...values) : undefined,
        average: values.length > 0 ? values.reduce((sum, value) => sum + value, 0) / values.length : undefined,
        slowest: values.length > 0 ? Math.max(...values) : undefined,
      };
    });
  }, [filteredRecentRaces, t]);

  const raceTrendData = useMemo(() => {
    const races = filteredRecentRaces
      .slice()
      .filter((race) => typeof race.t_total === 'number' && race.t_total > 0)
      .sort((left, right) => String(left.date_start ?? '').localeCompare(String(right.date_start ?? '')));

    const counts = new Map<RaceCategoryKey, number>();
    for (const race of races) {
      const category = normalizeRaceCategory(race);
      if (!category) continue;
      counts.set(category, (counts.get(category) ?? 0) + 1);
    }

    const eligibleCategories = Object.keys(categoryLabels)
      .filter((key) => (counts.get(key as RaceCategoryKey) ?? 0) >= 2) as RaceCategoryKey[];

    const categoryCharts = eligibleCategories.map((key) => {
      const rows = races
        .filter((race) => normalizeRaceCategory(race) === key)
        .map((race, index) => ({
          event: `${translateHyresultLocationText(race.location, language)} ${race.date_start?.slice(2, 4) ?? ''}`.trim() || t('results.raceLabel', { n: index + 1 }),
          total: race.t_total ?? 0,
        }));

      return {
        key,
        label: t(categoryLabels[key]),
        chartConfig: {
          total: { label: t(categoryLabels[key]), color: categoryChartColors[key] },
        },
        yDomain: buildTrendDomain(rows.map((row) => row.total)),
        rows,
      };
    });

    return {
      categoryCharts,
    };
  }, [filteredRecentRaces, language, t]);

  const bestTotalRankCards = useMemo(() => buildRankCards(filteredRecentRaces, 'rank'), [filteredRecentRaces]);
  const bestAgeGroupRankCards = useMemo(() => buildRankCards(filteredRecentRaces, 'rank_ag'), [filteredRecentRaces]);
  const selectedRaceDivisionRaces = useMemo(() => {
    if (!selectedRace) return [];

    const selectedDivision = normalizeDivisionFilterValue(selectedRace.division, selectedRace.gender);
    return (selectedProfile?.recentRaces ?? []).filter(
      (race) => normalizeDivisionFilterValue(race.division, race.gender) === selectedDivision,
    );
  }, [selectedRace, selectedProfile?.recentRaces]);
  const selectedRaceDivisionSplitStats = useMemo(
    () => buildSplitStatsFromRaces(selectedRaceDivisionRaces, t),
    [selectedRaceDivisionRaces, t],
  );
  const selectedRaceRadar = useMemo((): RadarMetricPoint[] | null => {
    if (!selectedRace || !selectedProfile) return null;

    // Prefer field-wide percentiles from result stats (score = 100 - topPercent)
    if (resultStats) {
      const ss = resultStats.stationStats ?? {};
      const ms = resultStats.metricStats ?? {};
      const points: RadarMetricPoint[] = [];

      if (ms.runs?.topPercent !== undefined) {
        points.push({ label: t('results.running'), score: Math.max(5, Math.min(99, 100 - ms.runs.topPercent)) });
      }
      const stationPairs: Array<[string, HyresultMetricStat | undefined]> = [
        [t(stationDefs[0].labelKey), ss.w1], [t(stationDefs[1].labelKey), ss.w2],
        [t(stationDefs[2].labelKey), ss.w3], [t(stationDefs[3].labelKey), ss.w4],
        [t(stationDefs[4].labelKey), ss.w5], [t(stationDefs[5].labelKey), ss.w6],
        [t('results.station.sandbagLungesCompact'), ss.w7], [t(stationDefs[7].labelKey), ss.w8],
      ];
      for (const [label, stat] of stationPairs) {
        if (stat?.topPercent !== undefined) {
          points.push({ label, score: Math.max(5, Math.min(99, 100 - stat.topPercent)) });
        }
      }
      if (points.length >= 3) return points;
    }

    // Fall back to PB-based scoring
    const points = buildRaceRadar(selectedRace, selectedRaceDivisionSplitStats, t);
    return points.length >= 3 ? points : null;
  }, [selectedRace, selectedProfile, resultStats, selectedRaceDivisionSplitStats, t]);

  const selectedRaceStationTiles = useMemo((): RaceStationTile[] => {
    if (!selectedRace || !selectedProfile) return [];
    const ss = resultStats?.stationStats;
    const stationStatsByKey: Record<string, HyresultMetricStat | undefined> = {
      t_w1: ss?.w1, t_w2: ss?.w2, t_w3: ss?.w3, t_w4: ss?.w4,
      t_w5: ss?.w5, t_w6: ss?.w6, t_w7: ss?.w7, t_w8: ss?.w8,
    };

    return stationDefs
      .map((def) => {
        const time = readRaceMetric(selectedRace, def.key);
        if (!time) return null;
        const splitStat = selectedRaceDivisionSplitStats.find((s) => s.key === String(def.key));
        const fieldStat = stationStatsByKey[String(def.key)];
        return {
          key: String(def.key),
          label: t(def.labelKey),
          time,
          pbTime: splitStat?.fastest,
          avgTime: splitStat?.average,
          rank: fieldStat?.rank,
          sampleSize: fieldStat?.n_total,
          topPercent: fieldStat?.topPercent,
        } as RaceStationTile;
      })
      .filter((tile): tile is RaceStationTile => tile !== null);
  }, [selectedRace, selectedProfile, resultStats, selectedRaceDivisionSplitStats, t]);

  const importSuccessMessage = successMessage?.kind === 'import'
    ? successMessage
    : null;
  const resultsSuccessMessage = successMessage?.kind === 'results'
    ? successMessage
    : null;

  const handleSearch = async () => {
    const trimmed = `${firstName} ${lastName}`.trim();
    if (!firstName.trim() || !lastName.trim()) {
      setError(t('results.error.enterName'));
      return;
    }

    if (isOffline) {
      setError(t('results.error.offlineCheck'));
      return;
    }

    setSearching(true);
    setSuccessMessage(null);
    setError(null);
    setCandidates([]);
    try {
      const rawCandidates = await retryHyresultRequest(() => searchHyresultAthletes(trimmed));
      const nextCandidates = dedupeSwappedCandidates(rawCandidates);
      const exactCandidate = findUniqueExactCandidate(trimmed, nextCandidates);

      if (nextCandidates.length === 0) {
        setError(t('results.error.notFound'));
      } else if (exactCandidate) {
        await handleSelectCandidate(exactCandidate);
      } else if (nextCandidates.length === 1) {
        await handleSelectCandidate(nextCandidates[0]);
      } else {
        setCandidates(nextCandidates);
        setSuccessMessage({
          kind: 'results',
          title: t('results.success.foundTitle'),
          description: t('results.success.foundDescription'),
        });
      }
    } catch (searchError) {
      setError(getResultsErrorMessage(searchError, 'results.error.checkFailed', t));
    } finally {
      setSearching(false);
    }
  };

  const persistHyresultProfile = (nextHyresultProfile: HyresultAthleteProfile) => {
    const normalizedProfile = normalizeHyresultProfile(nextHyresultProfile) ?? nextHyresultProfile;
    const storedName = splitStoredName(normalizedProfile.name);
    setFirstName(storedName.firstName);
    setLastName(storedName.lastName);
    setCheckedProfile(normalizedProfile);
    saveStoredHyresultLookupProfile(normalizedProfile);
  };

  const handleSelectCandidate = async (candidate: HyresultAthleteCandidate) => {
    if (isOffline) {
      setError(t('results.error.offlineLoad'));
      return;
    }

    setLoadingProfile(true);
    setError(null);
    setSuccessMessage(null);
    try {
      const sourceUrls = Array.from(new Set(candidate.sourceUrls ?? [candidate.url]));
      const mergedProfiles = await retryHyresultRequest(() => Promise.all(sourceUrls.map((url) => fetchHyresultAthleteProfile(url))));
      const nextHyresultProfile = mergeAthleteProfiles(mergedProfiles, candidate);
      persistHyresultProfile(nextHyresultProfile);
      setCandidates([]);
      setSuccessMessage({
        kind: 'results',
        title: t('results.success.readyTitle'),
        description: t('results.success.readyDescription'),
      });
    } catch (loadError) {
      setError(getResultsErrorMessage(loadError, 'results.error.loadFailed', t));
    } finally {
      setLoadingProfile(false);
    }
  };

  const handleRefresh = async () => {
    if (!selectedProfile?.url) return;
    if (isOffline) {
      setError(t('results.error.offlineCheck'));
      return;
    }
    setLoadingProfile(true);
    setSuccessMessage(null);
    setError(null);
    try {
      const sourceUrls = Array.from(new Set(selectedProfile.sourceUrls ?? [selectedProfile.url]));
      const refreshedProfiles = await retryHyresultRequest(() => Promise.all(sourceUrls.map((url) => fetchHyresultAthleteProfile(url, { forceRefresh: true }))));
      const refreshedProfile = mergeAthleteProfiles(refreshedProfiles, selectedProfile);
      persistHyresultProfile(refreshedProfile);
      setSuccessMessage({
        kind: 'results',
        title: t('results.success.readyTitle'),
        description: t('results.success.readyDescription'),
      });
    } catch (refreshError) {
      setError(getResultsErrorMessage(refreshError, 'results.error.refreshFailed', t));
    } finally {
      setLoadingProfile(false);
    }
  };

  const handleImport = () => {
    if (!profile || !selectedProfile) return;
    setError(null);
    const nextProfile = importProfileStats(profile, selectedProfile, `${firstName} ${lastName}`.trim());
    saveStoredProfile(nextProfile);
    setProfile(nextProfile);
    setCheckedProfile(selectedProfile);
    saveStoredHyresultLookupProfile(selectedProfile);
    setSuccessMessage({
      kind: 'import',
      title: t('results.success.importTitle'),
      description: t('results.success.importDescription'),
    });
  };

  const handleCheckResults = async () => {
    if (isOffline) {
      setError(t('results.error.offlineCheck'));
      return;
    }

    const enteredName = `${firstName} ${lastName}`.trim();
    const selectedName = selectedProfile?.name?.trim();

    if (selectedProfile?.url && enteredName && selectedName && namesMatchByVariant(enteredName, selectedName)) {
      await handleRefresh();
      return;
    }

    await handleSearch();
  };

  const handleBottomNavChange = (tab: TabType) => {
    if (tab === 'results') return;
    navigate('/', { state: { tab } });
  };

  return (
    <div className="min-h-[100dvh] px-4 pb-24 pt-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-center justify-between gap-3 pt-1">
          {isStandaloneAthlete ? (
            <>
              <Button type="button" variant="ghost" className="h-10 rounded-full px-3" onClick={() => navigate(standaloneReturnTo || '/profile/hyresult/events')}>
                <ArrowLeft className="h-4 w-4" />
                {t('common.back')}
              </Button>
              <Button type="button" variant="outline" className="h-10 rounded-full gap-2 px-4" disabled={loadingProfile || isOffline} onClick={() => void handleRefresh()}>
                <RefreshCw className={loadingProfile ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
                {t('results.rankings.refresh')}
              </Button>
            </>
          ) : (
            <nav className="grid w-full grid-cols-3 gap-1 rounded-3xl border border-border/50 bg-background/70 p-1.5 shadow-card">
              <Button
                type="button"
                variant="ghost"
                className="h-12 gap-1.5 rounded-[22px] bg-primary px-1.5 text-[12px] font-semibold text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground sm:px-2 sm:text-sm"
                onClick={() => navigate('/profile/hyresult')}
              >
                <UserRoundSearch className="h-4 w-4" />
                <span className="min-w-0 whitespace-normal text-center leading-tight sm:whitespace-nowrap">{t('results.menu.personal')}</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="h-12 gap-1.5 rounded-[22px] px-1.5 text-[12px] font-semibold text-muted-foreground hover:bg-secondary/70 hover:text-foreground sm:px-2 sm:text-sm"
                onClick={() => navigate('/profile/hyresult/events')}
              >
                <CalendarDays className="h-4 w-4" />
                <span className="min-w-0 whitespace-normal text-center leading-tight sm:whitespace-nowrap">{t('results.menu.races')}</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="h-12 gap-1.5 rounded-[22px] px-1.5 text-[12px] font-semibold text-muted-foreground hover:bg-secondary/70 hover:text-foreground sm:px-2 sm:text-sm"
                onClick={() => navigate('/profile/hyresult/rankings')}
              >
                <Trophy className="h-4 w-4" />
                <span className="min-w-0 whitespace-normal text-center leading-tight sm:whitespace-nowrap">{t('results.menu.rankings')}</span>
              </Button>
            </nav>
          )}
        </div>

        {isStandaloneAthlete && error && (
          <Alert variant="destructive" className="border-destructive/40 bg-destructive/5">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>{t('results.error.title')}</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {isStandaloneAthlete && loadingProfile && !selectedProfile && (
          <div className="flex items-center gap-2 rounded-2xl bg-secondary/30 p-4 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t('common.loading')}
          </div>
        )}

        <section className={isStandaloneAthlete ? 'grid gap-4' : 'grid gap-4 lg:grid-cols-[1.15fr_0.85fr]'}>
          {!isStandaloneAthlete && (
            <div className="gradient-card rounded-3xl border border-border/50 p-5 shadow-card">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                <UserRoundSearch className="h-3.5 w-3.5 text-primary" />
                {t('results.findAthlete')}
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto]">
                <Input
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  placeholder={t('results.name')}
                  autoComplete="given-name"
                  className="h-12 border-border/50 bg-background/60"
                />
                <Input
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                  placeholder={t('results.surname')}
                  autoComplete="family-name"
                  className="h-12 border-border/50 bg-background/60"
                />
                <Button type="button" variant="hero" className="h-12 min-w-44" disabled={searching || loadingProfile || isOffline} onClick={handleCheckResults}>
                  {searching ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                  {searching || loadingProfile ? t('results.checking') : t('results.checkResults')}
                </Button>
              </div>

              {resultsSuccessMessage && (
                <Alert className="mt-4 border-primary/30 bg-primary/5 text-foreground shadow-card">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <AlertTitle>{resultsSuccessMessage.title}</AlertTitle>
                  <AlertDescription>{resultsSuccessMessage.description}</AlertDescription>
                </Alert>
              )}

              {error && (
                <Alert variant="destructive" className="mt-4 border-destructive/40 bg-destructive/5">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>{t('results.error.title')}</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {candidates.length > 1 && (
                <div className="mt-5 space-y-3">
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">{t('results.chooseAthlete')}</div>
                  <div className="grid gap-3">
                    {candidates.map((candidate) => (
                      <button
                        key={candidate.url}
                        type="button"
                        onClick={() => handleSelectCandidate(candidate)}
                        disabled={loadingProfile || isOffline}
                        className="rounded-2xl border border-border/50 bg-background/70 p-4 text-left transition-colors hover:border-primary/40 hover:bg-background"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-base font-semibold text-foreground">{candidate.name}</div>
                            <div className="mt-1 text-xs text-muted-foreground">{[formatHyresultNationality(candidate.nationality), candidate.summary].filter(Boolean).join(' • ')}</div>
                            <div className="mt-2 text-xs text-muted-foreground">{buildRaceSubtitle(candidate, t)}</div>
                          </div>
                          <div className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                            {t('results.open')}
                            <ArrowRight className="h-3.5 w-3.5" />
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="rounded-3xl border border-border/50 bg-[radial-gradient(circle_at_top,_rgba(249,115,22,0.16),_transparent_60%),linear-gradient(180deg,rgba(24,24,27,0.98),rgba(12,10,9,0.98))] p-5 shadow-card">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary/90">
              <Trophy className="h-3.5 w-3.5" />
              {t('results.athleteSummary')}
            </div>

            {selectedProfile ? (
              <div className="mt-4 space-y-5">
                <div>
                  <div className="text-2xl font-heading text-white">{selectedProfile.name}</div>
                  <div className="mt-2 text-sm text-white/70">{formatHyresultNationality(selectedProfile.nationality) || t('results.nationalityUnavailable')}</div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: t('results.races'), value: selectedProfile.races },
                    { label: t('results.divisions'), value: selectedProfile.divisions },
                    { label: t('results.seasons'), value: selectedProfile.seasons },
                    { label: t('results.partners'), value: selectedProfile.partners },
                  ].map((item) => (
                    <div key={item.label} className="rounded-2xl border border-white/10 bg-white/5 p-3">
                      <div className="text-[11px] uppercase tracking-[0.18em] text-white/55">{item.label}</div>
                      <div className="mt-1 text-xl font-semibold text-white">{item.value}</div>
                    </div>
                  ))}
                </div>

                <Button type="button" variant="hero" className="h-12 w-full" onClick={handleImport}>
                  {t('results.importTrainingProfile')}
                </Button>

                {importSuccessMessage && (
                  <Alert className="border-primary/30 bg-primary/10 text-white shadow-card">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <AlertTitle>{importSuccessMessage.title}</AlertTitle>
                    <AlertDescription className="text-white/80">{importSuccessMessage.description}</AlertDescription>
                  </Alert>
                )}
              </div>
            ) : (
              <div className="mt-5 rounded-2xl border border-dashed border-white/15 bg-white/5 p-6 text-sm text-white/65">
                {t('results.emptySummary')}
              </div>
            )}
          </div>
        </section>

        {selectedProfile && (
          <section className="space-y-4">
            <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as StatsSubpage)}>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="overflow-x-auto">
                  <TabsList className="inline-flex h-auto w-max min-w-full justify-start gap-6 rounded-none border-b border-border/40 bg-transparent p-0">
                    <TabsTrigger value="races" className="rounded-none border-b-2 border-transparent px-0 pb-3 pt-0 text-lg font-medium text-muted-foreground shadow-none transition-colors data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none">{t('results.races')}</TabsTrigger>
                    <TabsTrigger value="personal-bests" className="rounded-none border-b-2 border-transparent px-0 pb-3 pt-0 text-lg font-medium text-muted-foreground shadow-none transition-colors data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none">{t('results.pbs')}</TabsTrigger>
                    <TabsTrigger value="timings" className="rounded-none border-b-2 border-transparent px-0 pb-3 pt-0 text-lg font-medium text-muted-foreground shadow-none transition-colors data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none">{t('results.timings')}</TabsTrigger>
                  </TabsList>
                </div>

                <div className="w-full sm:w-[220px]">
                  <Select value={divisionFilter} onValueChange={setDivisionFilter}>
                    <SelectTrigger className="h-11 border-border/50 bg-background/60">
                      <SelectValue placeholder={t('results.allDivs')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t('results.allDivs')}</SelectItem>
                      {divisionFilterOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {`${option.label} (${option.count})`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <TabsContent value="races" className="mt-6 space-y-4">
                <div className="space-y-4">
                <div className="grid gap-3">
                  {filteredRecentRaces.map((race) => (
                    <button
                      key={`${race.idp}-${race.date_start ?? ''}`}
                      type="button"
                      onClick={() => setSelectedRace(race)}
                      className="gradient-card w-full overflow-hidden rounded-2xl border border-border/50 px-4 py-3 text-left shadow-card transition-colors hover:border-primary/40 hover:bg-background/90 sm:px-5 sm:py-4"
                    >
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 sm:gap-4">
                        <div className="min-w-0 flex-1">
                          <div className="break-words text-[1.15rem] font-semibold leading-tight text-foreground sm:text-[1.35rem]">{translateHyresultLocationText(translateResultsSourceText(race.name || race.location, language, t), language) || race.location}</div>
                            <div className="mt-1 break-words text-lg leading-tight text-muted-foreground/95">{buildRaceCategoryLine(race, language, t)}</div>
                          {buildRacePartnerLine(race, selectedProfile.name) && (
                            <div className="mt-2 break-words text-base leading-tight text-foreground/82">{buildRacePartnerLine(race, selectedProfile.name)}</div>
                          )}
                        </div>
                        <div className="max-w-[38vw] shrink-0 text-right sm:max-w-none">
                          <div className="whitespace-nowrap font-mono text-[1.05rem] font-medium tracking-[0.04em] text-foreground sm:text-[1.3rem]">{formatSeconds(race.t_total ?? undefined)}</div>
                          <div className="mt-1 text-[1.05rem] leading-none text-muted-foreground">{typeof race.rank === 'number' ? `#${race.rank}` : '—'}</div>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-col gap-2 border-t border-border/30 pt-3 text-xs uppercase tracking-[0.16em] text-muted-foreground sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-3">
                        <div className="min-w-0 truncate">{translateHyresultLocationText(race.location || t('results.locationUnavailable'), language)}</div>
                        <div className="text-left sm:text-right">{formatDate(race.date_start, language, t)}</div>
                      </div>
                    </button>
                  ))}
                </div>
                {filteredRecentRaces.length === 0 && (
                  <div className="rounded-2xl bg-secondary/30 p-4 text-sm text-muted-foreground">{t('results.noRacesForDivision')}</div>
                )}
                </div>
              </TabsContent>

              <TabsContent value="personal-bests" className="mt-6 grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
              <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
                <div className="space-y-6 xl:col-span-2">
                  <div className="space-y-3">
                    <div>
                      <h3 className="font-heading text-xl text-foreground">{t('results.personalBests')}</h3>
                    </div>
                    <div className="gradient-card overflow-hidden rounded-[26px] border border-border/50 shadow-card">
                      {filteredPersonalBests.map((pb) => (
                        <div key={`${pb.division}-${pb.gender}`} className="flex items-center gap-3 border-b border-border/40 px-4 py-4 last:border-b-0 sm:px-5">
                          <div className="min-w-0 flex-1">
                            <div className="text-xl font-medium text-foreground">{translateResultsSourceText(`${pb.division} ${pb.gender}`.trim(), language, t)}</div>
                            <div className="mt-1 text-sm text-muted-foreground">{[translateHyresultLocationText(pb.location, language), pb.year].filter(Boolean).join(' ')}</div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="rounded-full bg-secondary px-4 py-1.5 font-mono text-lg font-semibold text-foreground shadow-sm">
                              {pb.formattedTime}
                            </div>
                          </div>
                        </div>
                      ))}
                      {filteredPersonalBests.length === 0 && (
                        <div className="px-4 py-4 text-sm text-muted-foreground sm:px-5">{t('results.noPbsForDivision')}</div>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-6 xl:grid-cols-2">
                    <div className="space-y-3">
                      <div>
                        <h3 className="font-heading text-xl text-foreground">{t('results.bestRanksTotal')}</h3>
                      </div>
                      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                        {bestTotalRankCards.length > 0 ? bestTotalRankCards.map((card) => (
                          <div key={`total-${card.key}`} className="gradient-card relative flex min-h-[148px] w-full flex-col items-center justify-center rounded-[22px] border border-border/60 px-2 py-4 text-center shadow-card sm:min-h-36 sm:px-4 sm:py-5">
                            <div className="font-heading text-4xl leading-none text-foreground sm:text-5xl">{formatRankValue(card.value)}</div>
                            <div className="mt-5 text-xs font-semibold uppercase tracking-[0.04em] text-foreground sm:mt-6 sm:text-base">{t(card.labelKey)}</div>
                            {card.count > 1 && (
                              <div className="absolute bottom-2 right-0 z-10 translate-x-1/3 rounded-full border border-border/60 bg-background px-2 py-0.5 text-[11px] font-semibold text-foreground shadow-sm sm:bottom-3 sm:px-2.5 sm:py-1 sm:text-xs">
                                x{card.count}
                              </div>
                            )}
                          </div>
                        )) : (
                          <div className="rounded-2xl bg-secondary/30 p-4 text-sm text-muted-foreground">{t('results.noTotalRankHistory')}</div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <h3 className="font-heading text-xl text-foreground">{t('results.bestRanksAgeGroup')}</h3>
                      </div>
                      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                        {bestAgeGroupRankCards.length > 0 ? bestAgeGroupRankCards.map((card) => (
                          <div key={`age-${card.key}`} className="gradient-card relative flex min-h-[148px] w-full flex-col items-center justify-center rounded-[22px] border border-border/60 px-2 py-4 text-center shadow-card sm:min-h-36 sm:px-4 sm:py-5">
                            <div className="font-heading text-4xl leading-none text-foreground sm:text-5xl">{formatRankValue(card.value)}</div>
                            <div className="mt-5 text-xs font-semibold uppercase tracking-[0.04em] text-foreground sm:mt-6 sm:text-base">{t(card.labelKey)}</div>
                            {card.count > 1 && (
                              <div className="absolute bottom-2 right-0 z-10 translate-x-1/3 rounded-full border border-border/60 bg-background px-2 py-0.5 text-[11px] font-semibold text-foreground shadow-sm sm:bottom-3 sm:px-2.5 sm:py-1 sm:text-xs">
                                x{card.count}
                              </div>
                            )}
                          </div>
                        )) : (
                          <div className="rounded-2xl bg-secondary/30 p-4 text-sm text-muted-foreground">{t('results.noAgeGroupRankHistory')}</div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <h3 className="font-heading text-xl text-foreground">{t('results.categoryTrends')}</h3>
                    </div>
                    {raceTrendData.categoryCharts.length > 0 ? (
                      <div className="grid gap-4 xl:grid-cols-2">
                        {raceTrendData.categoryCharts.map((chart) => (
                          <div key={chart.key} className="gradient-card rounded-[26px] border border-border/50 p-4 shadow-card">
                            <div className="mb-3">
                              <div className="text-base font-semibold text-foreground">{chart.label}</div>
                              <div className="text-xs text-muted-foreground">{t('results.raceResultsCount', { n: chart.rows.length })}</div>
                            </div>
                            <ChartContainer config={chart.chartConfig} className="h-[260px] w-full aspect-auto">
                              <LineChart data={chart.rows}>
                                <CartesianGrid vertical={false} />
                                <XAxis dataKey="event" tickLine={false} axisLine={false} />
                                <YAxis domain={chart.yDomain} tickFormatter={(value) => formatSeconds(Number(value))} width={56} />
                                <ChartTooltip content={<ChartTooltipContent formatter={(value) => (<span className="font-mono font-medium text-foreground">{formatSeconds(Number(value))}</span>)} />} />
                                <Line
                                  type="monotone"
                                  dataKey="total"
                                  stroke="var(--color-total)"
                                  strokeWidth={3}
                                  dot={{ fill: 'var(--color-total)' }}
                                  activeDot={{ r: 6 }}
                                />
                              </LineChart>
                            </ChartContainer>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-2xl bg-secondary/30 p-4 text-sm text-muted-foreground">{t('results.categoryTrendEmpty')}</div>
                    )}
                  </div>
                </div>
              </div>
              </TabsContent>

              <TabsContent value="timings" className="mt-6">
              <div>
                <div>
                  <div className="w-full">
                    <div className="grid grid-cols-[minmax(0,1fr)_58px_58px_58px] items-center gap-1.5 px-1 py-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground sm:grid-cols-[minmax(220px,2fr)_92px_92px_92px] sm:gap-4 sm:px-4 sm:text-[11px] sm:tracking-[0.18em]">
                      <div>{t('results.split')}</div>
                      <div className="text-right">{t('results.fastest')}</div>
                      <div className="text-right">{t('results.average')}</div>
                      <div className="text-right">{t('results.slowest')}</div>
                    </div>

                    {timingRows.map((row) => (
                      <div
                        key={row.key}
                        className={row.kind === 'station'
                          ? 'grid grid-cols-[minmax(0,1fr)_58px_58px_58px] items-center gap-1.5 bg-secondary/35 px-1 py-3 sm:grid-cols-[minmax(220px,2fr)_92px_92px_92px] sm:gap-4 sm:px-4 sm:py-4'
                          : 'grid grid-cols-[minmax(0,1fr)_58px_58px_58px] items-center gap-1.5 px-1 py-3 sm:grid-cols-[minmax(220px,2fr)_92px_92px_92px] sm:gap-4 sm:px-4 sm:py-4'}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className={row.kind === 'run' ? 'inline-flex h-8 min-w-8 items-center justify-center rounded-xl bg-secondary text-foreground text-xs font-semibold sm:h-9 sm:min-w-9 sm:text-sm' : 'inline-flex h-8 min-w-8 items-center justify-center rounded-xl bg-primary/15 text-primary text-xs font-semibold sm:h-9 sm:min-w-9 sm:text-sm'}>
                            {row.index}
                          </div>
                          <div className="min-w-0 text-[13px] font-medium leading-tight text-foreground whitespace-normal break-words sm:max-w-none sm:text-base">
                            {row.label}
                          </div>
                        </div>
                        <div className="text-right font-mono text-[13px] text-foreground sm:text-base">{formatSeconds(row.fastest)}</div>
                        <div className="text-right font-mono text-[13px] text-foreground sm:text-base">{formatSeconds(row.average)}</div>
                        <div className="text-right font-mono text-[13px] text-foreground sm:text-base">{formatSeconds(row.slowest)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              </TabsContent>
            </Tabs>
          </section>
        )}

        <Dialog open={Boolean(selectedRace)} onOpenChange={(open) => { if (!open) setSelectedRace(null); }}>
          <DialogContent hideClose className="max-h-[90vh] overflow-y-auto sm:max-w-5xl">
            {selectedRace && (
              <>
                <DialogHeader className="space-y-4">
                  <div className="flex items-start justify-between gap-4 pr-1">
                    <div className="min-w-0 space-y-2 text-left">
                      <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
                        {[translateResultsSourceText(selectedRace.division, language, t), categoryLabel(selectedRace, language, t), selectedRace.agegroup]
                          .filter(Boolean)
                          .join(' / ')}
                      </div>
                      <DialogTitle className="font-heading text-3xl leading-none text-foreground sm:text-4xl">
                        {translateHyresultLocationText(selectedRace.location, language)}
                      </DialogTitle>
                      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                        <span>{formatDate(selectedRace.date_start, language, t)}</span>
                      </div>
                      {buildRacePartnerLine(selectedRace, selectedProfile?.name) && (
                        <div className="text-sm text-muted-foreground/85">
                          {buildRacePartnerLine(selectedRace, selectedProfile?.name)}
                        </div>
                      )}
                    </div>
                    <DialogClose asChild>
                      <button
                        type="button"
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border/70 bg-background/80 text-2xl leading-none text-muted-foreground transition-colors hover:text-foreground"
                        aria-label={t('results.close')}
                      >
                        ×
                      </button>
                    </DialogClose>
                  </div>
                </DialogHeader>

                <div className="space-y-6">
                  {/* ── Race Stats ─────────────────────────────────────── */}
                  <div className="space-y-3">
                    <h3 className="font-heading text-xl text-foreground">{t('results.raceStats')}</h3>
                    <div className="grid grid-cols-2 gap-3">
                      {([
                        { label: t('results.totalTime'), key: 't_total' as keyof HyresultRaceResult, color: '#eab308', statKey: 'total' },
                        { label: t('results.running'), key: 't_ra' as keyof HyresultRaceResult, color: '#ff3b6b', statKey: 'runs' },
                        { label: t('results.workouts'), key: 't_wa' as keyof HyresultRaceResult, color: '#6366f1', statKey: 'workouts' },
                        { label: t('results.roxzone'), key: 't_rx' as keyof HyresultRaceResult, color: '#06b6d4', statKey: 'roxzone' },
                      ] as const).map((item) => {
                        const fieldStat = resultStats?.metricStats?.[item.statKey];
                        const val = readRaceMetric(selectedRace!, item.key) ?? fieldStat?.time;
                        const rank = fieldStat?.rank ?? (item.statKey === 'total' && typeof selectedRace?.rank === 'number' ? selectedRace.rank : null);
                        const nTotal = fieldStat?.n_total;
                        const topPct = fieldStat?.topPercent;
                        return (
                          <div key={item.key} className="gradient-card rounded-[22px] border border-border/50 p-4 shadow-card">
                            <div className="text-[11px] uppercase tracking-[0.14em]" style={{ color: item.color }}>{item.label}</div>
                            <div className="mt-1.5 font-mono text-[22px] font-semibold leading-tight" style={{ color: item.color }}>
                              {val ? formatSeconds(val) : '—'}
                            </div>
                            {(rank !== null || topPct !== undefined || loadingResultStats) && (
                              <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5 text-xs text-muted-foreground">
                                {rank !== null && (
                                  <span>{nTotal ? t('results.rankOf', { rank, total: nTotal }) : t('results.rankOverall', { rank })}</span>
                                )}
                                {topPct !== undefined && (
                                  <span className="font-semibold" style={{ color: item.color }}>{t('results.topPercent', { percent: formatPercent(topPct) })}</span>
                                )}
                                {loadingResultStats && !fieldStat && (
                                  <span className="opacity-50">…</span>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* ── Performance Radar + Workout Summary ───────────── */}
                  {selectedRaceRadar && (
                    <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
                      <div className="space-y-3">
                        <div>
                          <h3 className="font-heading text-xl text-foreground">{t('results.performanceRadar')}</h3>
                          <p className="mt-1 text-sm text-muted-foreground">{t('results.performanceRadarDescription')}</p>
                        </div>
                        <div className="gradient-card rounded-[26px] border border-border/50 p-4 shadow-card">
                          <ChartContainer config={{ score: { label: t('results.performance'), color: '#f5df4d' } }} className="h-[300px] w-full aspect-auto">
                            <RadarChart data={selectedRaceRadar} outerRadius="72%">
                              <PolarGrid gridType="polygon" stroke="hsl(var(--border))" />
                              <PolarAngleAxis dataKey="label" tick={<RadarAxisTick />} />
                              <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                              <Radar dataKey="score" stroke="#f5df4d" fill="#f5df4d" fillOpacity={0.3} strokeWidth={2.5} dot={{ fill: '#f5df4d', r: 3 }} />
                            </RadarChart>
                          </ChartContainer>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <h3 className="font-heading text-xl text-foreground">{t('results.workoutSummary')}</h3>
                          <p className="mt-1 text-sm text-muted-foreground">{t('results.workoutSummaryDescription')}</p>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                          {(() => {
                            const stationTimes = selectedRaceStationTiles.map((t) => t.time);
                            const workoutTotal = readRaceMetric(selectedRace!, 't_wa') ?? (stationTimes.length > 0 ? stationTimes.reduce((s, v) => s + v, 0) : undefined);
                            const workoutAverage = stationTimes.length > 0 ? stationTimes.reduce((s, v) => s + v, 0) / stationTimes.length : undefined;
                            const totalTime = readRaceMetric(selectedRace!, 't_total');
                            const workoutRatio = workoutTotal && totalTime ? (workoutTotal / totalTime) * 100 : undefined;
                            return [
                              { label: t('results.workoutTotal'), value: formatSeconds(workoutTotal) },
                              { label: t('results.workoutAverage'), value: formatSeconds(workoutAverage) },
                              { label: t('results.workoutRatio'), value: workoutRatio ? `${workoutRatio.toFixed(1)}%` : '—' },
                            ].map((item) => (
                              <div key={item.label} className="gradient-card rounded-[22px] border border-border/50 px-3 py-4 text-center shadow-card">
                                <div className="font-mono text-xl font-semibold text-indigo-400 leading-tight">{item.value}</div>
                                <div className="mt-1.5 text-[11px] text-muted-foreground">{item.label}</div>
                              </div>
                            ));
                          })()}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── Station Breakdown ──────────────────────────────── */}
                  {selectedRaceStationTiles.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="font-heading text-xl text-foreground">{t('results.stationBreakdown')}</h3>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {selectedRaceStationTiles.map((tile) => {
                          const pbDelta = tile.pbTime !== undefined ? tile.time - tile.pbTime : undefined;
                          const avgDelta = tile.avgTime !== undefined ? tile.time - tile.avgTime : undefined;
                          return (
                            <div key={tile.key} className="gradient-card rounded-[22px] border border-border/50 p-3 shadow-card text-center">
                              <div className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">{tile.label}</div>
                              <div className="mt-1.5 font-mono text-lg font-semibold text-indigo-400 leading-tight">{formatSeconds(tile.time)}</div>
                              {(tile.topPercent !== undefined || tile.rank !== undefined) && (
                                <div className="mt-1 text-[11px] font-semibold text-indigo-300">
                                  {tile.rank !== undefined && (
                                    <span>{tile.sampleSize ? t('results.rankOf', { rank: tile.rank, total: tile.sampleSize }) : `#${tile.rank}`}</span>
                                  )}
                                  {tile.rank !== undefined && tile.topPercent !== undefined && <span> &middot; </span>}
                                  {tile.topPercent !== undefined && <span>{t('results.topPercent', { percent: formatPercent(tile.topPercent) })}</span>}
                                </div>
                              )}
                              {pbDelta !== undefined && (
                                <div className={`mt-0.5 text-[11px] font-medium ${pbDelta > 0 ? 'text-red-400' : pbDelta < 0 ? 'text-green-400' : 'text-yellow-400'}`}>
                                  {pbDelta === 0 ? t('results.pbBadge') : t('results.vsPb', { delta: `${pbDelta > 0 ? '+' : '-'}${formatSeconds(Math.abs(pbDelta))}` })}
                                </div>
                              )}
                              {avgDelta !== undefined && (
                                <div className={`mt-0.5 text-[11px] font-medium ${avgDelta > 0 ? 'text-red-400/90' : avgDelta < 0 ? 'text-green-400/90' : 'text-muted-foreground'}`}>
                                  {avgDelta === 0 ? t('results.avg') : t('results.vsAvg', { delta: `${avgDelta > 0 ? '+' : '-'}${formatSeconds(Math.abs(avgDelta))}` })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>

      <BottomNav activeTab="results" onTabChange={handleBottomNavChange} />
    </div>
  );
};

export default HyresultAthletePage;
