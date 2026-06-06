import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CalendarDays, Loader2, RefreshCw, Search, Users } from 'lucide-react';
import { BottomNav, TabType } from '@/components/BottomNav';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useLanguage } from '@/contexts/LanguageContext';
import { fetchHyresultAthleteProfile, fetchHyresultEventDetail, fetchHyresultEvents, fetchHyresultRaceTable } from '@/lib/hyresult';
import { getHyresultFlagUrl } from '@/lib/hyresultFlags';
import { formatHyresultEventLocation, translateHyresultLocationName, translateHyresultLocationText } from '@/lib/hyresultLocations';
import {
  HyresultEventDetail,
  HyresultEventDivision,
  HyresultEventSummary,
  HyresultPersonalBest,
  HyresultRaceTable,
  HyresultRaceTableKind,
} from '@/types';

const ALL_VALUE = '__all__';
const EVENTS_CACHE_PREFIX = 'hyresult-events-cache-v1';
const EVENT_DETAIL_CACHE_PREFIX = 'hyresult-event-detail-cache-v1';
const RACE_TABLE_CACHE_PREFIX = 'hyresult-race-table-cache-v3';
const STARTER_PR_CACHE_PREFIX = 'hyresult-starter-pr-cache-v1';
const RACE_TABLE_CACHE_TTL_MS = 12 * 60 * 60 * 1000;
const STARTER_PR_BATCH_SIZE = 8;
const AGE_GROUP_QUERY_PARAM = 'ageGroup';
const EVENT_YEAR_QUERY_PARAM = 'year';
const EVENT_MONTH_QUERY_PARAM = 'month';
const EVENT_REGION_QUERY_PARAM = 'region';
const EVENT_NATION_QUERY_PARAM = 'nation';
const EVENT_ALL_MONTH_QUERY_VALUE = 'all';

const monthOptions = [
  { value: '1', en: 'Jan', zh: '1月' },
  { value: '2', en: 'Feb', zh: '2月' },
  { value: '3', en: 'Mar', zh: '3月' },
  { value: '4', en: 'Apr', zh: '4月' },
  { value: '5', en: 'May', zh: '5月' },
  { value: '6', en: 'Jun', zh: '6月' },
  { value: '7', en: 'Jul', zh: '7月' },
  { value: '8', en: 'Aug', zh: '8月' },
  { value: '9', en: 'Sep', zh: '9月' },
  { value: '10', en: 'Oct', zh: '10月' },
  { value: '11', en: 'Nov', zh: '11月' },
  { value: '12', en: 'Dec', zh: '12月' },
];

const monthIndexes: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

function formatTimestamp(value: string | undefined, language: 'en' | 'zh'): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString(language === 'zh' ? 'zh-CN' : undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getCurrentEventFilterDate(): { year: string; month: string } {
  const now = new Date();
  return {
    year: String(now.getFullYear()),
    month: String(now.getMonth() + 1),
  };
}

type EventFilterState = {
  year: string;
  month: string;
  region: string;
  nation: string;
};

function isValidMonthFilter(value: string): boolean {
  return value === ALL_VALUE || monthOptions.some((option) => option.value === value);
}

function readEventFiltersFromSearch(search: string, fallbackDate: { year: string; month: string }): EventFilterState {
  const params = new URLSearchParams(search);
  const year = params.get(EVENT_YEAR_QUERY_PARAM)?.trim() || fallbackDate.year;
  const rawMonth = params.get(EVENT_MONTH_QUERY_PARAM)?.trim();
  const month = rawMonth === EVENT_ALL_MONTH_QUERY_VALUE
    ? ALL_VALUE
    : rawMonth && isValidMonthFilter(rawMonth)
      ? rawMonth
      : fallbackDate.month;

  return {
    year,
    month,
    region: params.get(EVENT_REGION_QUERY_PARAM)?.trim() || ALL_VALUE,
    nation: params.get(EVENT_NATION_QUERY_PARAM)?.trim() || ALL_VALUE,
  };
}

function buildEventFilterSearch(filters: EventFilterState): string {
  const params = new URLSearchParams();
  params.set(EVENT_YEAR_QUERY_PARAM, filters.year);
  params.set(EVENT_MONTH_QUERY_PARAM, filters.month === ALL_VALUE ? EVENT_ALL_MONTH_QUERY_VALUE : filters.month);
  if (filters.region !== ALL_VALUE) params.set(EVENT_REGION_QUERY_PARAM, filters.region);
  if (filters.nation !== ALL_VALUE) params.set(EVENT_NATION_QUERY_PARAM, filters.nation);

  return `?${params.toString()}`;
}

function formatYearOption(value: string, language: 'en' | 'zh'): string {
  return language === 'zh' ? `${value}年` : value;
}

function translateRaceText(value: string | undefined, language: 'en' | 'zh', t: (key: string) => string): string {
  const text = `${value ?? ''}`.trim();
  if (!text || language !== 'zh') return text;

  return text
    .replace(/\bHYROX TEAM RELAY\b/gi, t('results.source.hyroxTeamRelay'))
    .replace(/\bHYROX ELITE\b/gi, t('results.source.hyroxElite'))
    .replace(/\bHYROX ADAPTIVE\b/gi, t('results.source.hyroxAdaptive'))
    .replace(/\bHYROX DOUBLES\b/gi, t('results.source.hyroxDoubles'))
    .replace(/\bTEAM RELAY\b/gi, t('results.source.teamRelay'))
    .replace(/\bDOUBLES\b/gi, t('results.source.doubles'))
    .replace(/\bWOMEN\b/gi, t('results.source.women'))
    .replace(/\bMEN\b/gi, t('results.source.men'))
    .replace(/\bMIXED\b/gi, t('results.source.mixed'))
    .replace(/\bELITE\b/gi, t('results.source.elite'))
    .replace(/\bADAPTIVE\b/gi, t('results.source.adaptive'))
    .replace(/\bPRO\b/gi, t('results.source.pro'))
    .replace(/\bOPEN\b/gi, t('results.source.open'))
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function translateEventMessage(value: string | undefined, language: 'en' | 'zh', t: (key: string) => string): string | undefined {
  const text = `${value ?? ''}`.trim();
  if (!text) return undefined;
  if (language !== 'zh') return text;

  if (/Divisions and qualification slots will be announced a few days ahead\.\s*Rankings and results are available shortly after the races\./i.test(text)) {
    return t('results.events.message.qualificationsPending');
  }

  return text;
}

function formatRelativeEventDateLabel(value: string | undefined, language: 'en' | 'zh'): string {
  const text = `${value ?? ''}`.trim();
  if (!text || language !== 'zh') return text;

  const lowerText = text.toLowerCase();
  const unitLabels: Record<string, string> = {
    day: '天',
    week: '周',
    month: '个月',
    year: '年',
  };
  const singleUnitLabels: Record<string, string> = {
    day: '一天',
    week: '一周',
    month: '一个月',
    year: '一年',
  };
  const countPattern = '(\\d+|a|an)';
  const unitPattern = '(day|week|month|year)s?';
  const parseCount = (valueText: string) => (valueText === 'a' || valueText === 'an' ? 1 : Number.parseInt(valueText, 10));
  const formatCount = (valueText: string, unit: string) => {
    const count = parseCount(valueText);
    if (count === 1 && (valueText === 'a' || valueText === 'an')) return singleUnitLabels[unit];
    return `${count}${unitLabels[unit]}`;
  };

  const overMatch = lowerText.match(new RegExp(`^over\\s+${countPattern}\\s+${unitPattern}\\s+ago$`));
  if (overMatch) return `${formatCount(overMatch[1], overMatch[2])}多前`;

  const aboutMatch = lowerText.match(new RegExp(`^(?:about|around)\\s+${countPattern}\\s+${unitPattern}\\s+ago$`));
  if (aboutMatch) return `约${formatCount(aboutMatch[1], aboutMatch[2])}前`;

  const almostMatch = lowerText.match(new RegExp(`^almost\\s+${countPattern}\\s+${unitPattern}\\s+ago$`));
  if (almostMatch) return `将近${formatCount(almostMatch[1], almostMatch[2])}前`;

  const agoMatch = lowerText.match(new RegExp(`^${countPattern}\\s+${unitPattern}\\s+ago$`));
  if (agoMatch) return `${formatCount(agoMatch[1], agoMatch[2])}前`;

  if (lowerText === 'today') return '今天';
  if (lowerText === 'yesterday') return '昨天';
  if (lowerText === 'tomorrow') return '明天';

  return text;
}

function formatEventStatus(event: HyresultEventSummary, language: 'en' | 'zh', t: (key: string, params?: Record<string, string | number>) => string): string | null {
  if (event.isLive) return t('results.events.live');

  const status = `${event.status ?? ''}`.trim();
  if (!status) return null;

  const daysMatch = status.match(/^in\s+(\d+)\s+days?$/i);
  if (daysMatch) {
    return t('results.events.status.days', { n: Number.parseInt(daysMatch[1], 10) });
  }

  if (/^today$/i.test(status)) return t('results.events.status.today');
  if (/^tomorrow$/i.test(status)) return t('results.events.status.tomorrow');

  return language === 'zh' ? status.replace(/^in\s+/i, '') : status;
}

function uniqueSorted(values: Array<string | undefined>): string[] {
  return Array.from(new Set(values.map((value) => `${value ?? ''}`.trim()).filter(Boolean))).sort((left, right) => left.localeCompare(right));
}

function buildYearOptions(currentYear: number): string[] {
  const years: string[] = [];
  for (let value = currentYear; value >= 2020; value -= 1) {
    years.push(String(value));
  }
  return years;
}

function getDivisionDisplayGroup(division: HyresultEventDivision): number {
  const label = `${division.label} ${division.key}`.toLowerCase();
  if (/\badaptive\b/.test(label)) return 3;
  if (/\brelay\b/.test(label)) return 2;
  if (/\bdoubles?\b/.test(label)) return 1;
  return 0;
}

function isAdaptiveDivision(division: HyresultEventDivision): boolean {
  return /\badaptive\b/.test(`${division.label} ${division.key}`.toLowerCase());
}

function hasVisibleStarterData(division: HyresultEventDivision): boolean {
  if (!division.starterUrl) return false;
  return isAdaptiveDivision(division) ? (division.starterCount ?? 0) > 0 : true;
}

function hasVisibleResultData(division: HyresultEventDivision, eventHasFinished: boolean): boolean {
  if (!eventHasFinished || !division.rankingUrl) return false;
  return isAdaptiveDivision(division) ? (division.resultCount ?? 0) > 0 : true;
}

function shouldShowEventDivision(division: HyresultEventDivision, eventHasFinished: boolean): boolean {
  if (!isAdaptiveDivision(division)) return true;
  return hasVisibleStarterData(division) || hasVisibleResultData(division, eventHasFinished);
}

function sortEventDivisions(divisions: HyresultEventDivision[]): HyresultEventDivision[] {
  return divisions
    .map((division, index) => ({ division, index }))
    .sort((left, right) => getDivisionDisplayGroup(left.division) - getDivisionDisplayGroup(right.division) || left.index - right.index)
    .map(({ division }) => division);
}

function normalizeDivisionKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/\bhyrox\b/g, ' ')
    .replace(/\b\d{2}\s*(?:\+|[-–—]\s*\d{2})\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\bopen\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasTeamDivisionWords(value: string): boolean {
  return value.split(' ').some((part) => part === 'double' || part === 'doubles' || part === 'team' || part === 'relay');
}

function buildPrLookupTargets(divisionKey: string): string[] {
  const target = normalizeDivisionKey(divisionKey);
  if (!target) return [];

  if (!hasTeamDivisionWords(target)) return [target];

  const parts = target.split(' ');
  const individualParts = parts.filter((part) => part !== 'double' && part !== 'doubles' && part !== 'team' && part !== 'relay' && part !== 'mixed');
  const targets = new Set<string>();

  if (individualParts.some((part) => part === 'men' || part === 'women')) {
    targets.add(individualParts.join(' '));
  }

  if (parts.includes('mixed')) {
    const prefix = individualParts.includes('pro') ? 'pro ' : '';
    targets.add(`${prefix}men`.trim());
    targets.add(`${prefix}women`.trim());
  }

  return Array.from(targets).filter(Boolean);
}

function normalizedPbCanMatchTarget(normalizedPb: string, target: string): boolean {
  return hasTeamDivisionWords(target) || !hasTeamDivisionWords(normalizedPb);
}

function findPrForDivision(personalBests: HyresultPersonalBest[], divisionKey: string): HyresultPersonalBest | undefined {
  const targets = buildPrLookupTargets(divisionKey);
  if (targets.length === 0) return undefined;

  return personalBests.find((pb) => {
    const normalized = normalizeDivisionKey(`${pb.division} ${pb.gender}`);
    return targets.some((target) => normalizedPbCanMatchTarget(normalized, target) && normalized === target);
  })
    ?? personalBests.find((pb) => {
      const normalized = normalizeDivisionKey(`${pb.division} ${pb.gender}`);
      const normalizedParts = normalized.split(' ');
      return targets.some((target) => (
        normalizedPbCanMatchTarget(normalized, target)
        && target.split(' ').every((part) => normalizedParts.includes(part))
      ));
    });
}

function getAgeGroupStart(value: string | undefined): number | null {
  const match = `${value ?? ''}`.match(/\d{2}/);
  return match ? Number.parseInt(match[0], 10) : null;
}

function sortAgeGroups(values: string[]): string[] {
  return values.slice().sort((left, right) => {
    const leftStart = getAgeGroupStart(left) ?? Number.MAX_SAFE_INTEGER;
    const rightStart = getAgeGroupStart(right) ?? Number.MAX_SAFE_INTEGER;
    if (leftStart !== rightStart) return leftStart - rightStart;
    return left.localeCompare(right);
  });
}

function buildAgeGroupOptions(entries: HyresultRaceTable['entries']): string[] {
  return sortAgeGroups(uniqueSorted(entries.map((entry) => entry.ageGroup)).filter((option) => option !== '55+'));
}

function readAgeGroupFilterFromSearch(search: string): string {
  const value = new URLSearchParams(search).get(AGE_GROUP_QUERY_PARAM);
  return value && value !== '__55_plus__' ? value : ALL_VALUE;
}

function matchesAgeGroupFilter(entry: HyresultRaceTable['entries'][number], filterValue: string): boolean {
  if (filterValue === ALL_VALUE) return true;
  return entry.ageGroup === filterValue;
}

function entryKey(entry: HyresultRaceTable['entries'][number], index: number): string {
  return `${entry.resultUrl ?? entry.athleteUrl}-${entry.wave ?? entry.rank ?? index}`;
}

function raceTableCacheKey(url: string, kind: HyresultRaceTableKind): string {
  return `${RACE_TABLE_CACHE_PREFIX}:${kind}:${encodeURIComponent(url)}`;
}

function raceRouteTableCacheKey(eventSlug: string, divisionKey: string, kind: HyresultRaceTableKind): string {
  return `${RACE_TABLE_CACHE_PREFIX}:route:${kind}:${encodeURIComponent(eventSlug)}:${encodeURIComponent(divisionKey)}`;
}

function eventsCacheKey(year: string, month: string): string {
  return `${EVENTS_CACHE_PREFIX}:${year}:${month}`;
}

function dedupeEventsBySlug(events: HyresultEventSummary[]): HyresultEventSummary[] {
  return Array.from(new Map(events.map((event) => [event.slug, event])).values());
}

function eventDetailCacheKey(slug: string): string {
  return `${EVENT_DETAIL_CACHE_PREFIX}:${encodeURIComponent(slug)}`;
}

function starterPrCacheKey(divisionKey: string, athleteUrl: string): string {
  const raceTypeKey = buildPrLookupTargets(divisionKey).join('__') || normalizeDivisionKey(divisionKey) || divisionKey;
  return `${STARTER_PR_CACHE_PREFIX}:${encodeURIComponent(raceTypeKey)}:${encodeURIComponent(athleteUrl)}`;
}

type StarterPrValue = { formattedPb: string; pbSeconds: number } | null;

function readStarterPrCache(divisionKey: string, athleteUrl: string): StarterPrValue | undefined {
  try {
    const raw = localStorage.getItem(starterPrCacheKey(divisionKey, athleteUrl));
    if (!raw) return undefined;

    const cached = JSON.parse(raw) as { cachedAt?: number; value?: StarterPrValue };
    if (!cached.cachedAt || Date.now() - cached.cachedAt > RACE_TABLE_CACHE_TTL_MS) return undefined;
    return cached.value ?? null;
  } catch {
    return undefined;
  }
}

function writeStarterPrCache(divisionKey: string, athleteUrl: string, value: StarterPrValue) {
  try {
    localStorage.setItem(starterPrCacheKey(divisionKey, athleteUrl), JSON.stringify({
      cachedAt: Date.now(),
      value,
    }));
  } catch {
    // PB is nice-to-have; table rendering should not depend on storage.
  }
}

function readTimedCache<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;

    const cached = JSON.parse(raw) as { cachedAt?: number; value?: T; table?: T };
    const value = typeof cached.value === 'undefined' ? cached.table : cached.value;
    if (!cached.cachedAt || typeof value === 'undefined' || Date.now() - cached.cachedAt > RACE_TABLE_CACHE_TTL_MS) return null;
    return value;
  } catch {
    return null;
  }
}

function writeTimedCache<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify({
      cachedAt: Date.now(),
      value,
    }));
  } catch {
    // Storage may be unavailable or full; live data should still work.
  }
}

function readRaceTableCache(url: string, kind: HyresultRaceTableKind): HyresultRaceTable | null {
  return readTimedCache<HyresultRaceTable>(raceTableCacheKey(url, kind));
}

function writeRaceTableCache(url: string, kind: HyresultRaceTableKind, table: HyresultRaceTable) {
  writeTimedCache(raceTableCacheKey(url, kind), table);
}

function readRaceRouteTableCache(eventSlug: string, divisionKey: string, kind: HyresultRaceTableKind): HyresultRaceTable | null {
  return readTimedCache<HyresultRaceTable>(raceRouteTableCacheKey(eventSlug, divisionKey, kind));
}

function writeRaceRouteTableCache(eventSlug: string, divisionKey: string, kind: HyresultRaceTableKind, table: HyresultRaceTable) {
  writeTimedCache(raceRouteTableCacheKey(eventSlug, divisionKey, kind), table);
}

function getAthleteSlugFromUrl(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.pathname.split('/').filter(Boolean).pop() ?? '';
  } catch {
    return url.split('/').filter(Boolean).pop() ?? '';
  }
}

function getEntryAthletes(entry: HyresultRaceTable['entries'][number]): Array<{ name: string; url: string; formattedPb?: string; pbSeconds?: number }> {
  return entry.athletes?.length ? entry.athletes : [{ name: entry.athleteName, url: entry.athleteUrl }];
}

function starterEntryDuplicateKey(entry: HyresultRaceTable['entries'][number]): string {
  const athleteKey = getEntryAthletes(entry)
    .map((athlete) => athlete.url || athlete.name.toLowerCase())
    .join('|');

  return `${normalizeDivisionKey(entry.division ?? '')}:${athleteKey || entry.athleteName.toLowerCase()}`;
}

function dedupeStarterEntries(entries: HyresultRaceTable['entries']): HyresultRaceTable['entries'] {
  const seen = new Set<string>();

  return entries.filter((entry) => {
    const key = starterEntryDuplicateKey(entry);
    if (seen.has(key)) return false;

    seen.add(key);
    return true;
  });
}

function getStarterPrValue(
  divisionKey: string | undefined,
  athlete: { url: string; formattedPb?: string; pbSeconds?: number },
  prByKey: Record<string, StarterPrValue>,
): StarterPrValue | undefined {
  if (divisionKey) {
    const value = prByKey[starterPrCacheKey(divisionKey, athlete.url)];
    if (value !== undefined) return value;
  }

  if (athlete.formattedPb && typeof athlete.pbSeconds === 'number') {
    return { formattedPb: athlete.formattedPb, pbSeconds: athlete.pbSeconds };
  }

  return undefined;
}

function getEntryPrSortSeconds(
  entry: HyresultRaceTable['entries'][number],
  divisionKey: string | undefined,
  prByKey: Record<string, StarterPrValue>,
): number {
  const values = getEntryAthletes(entry)
    .map((athlete) => getStarterPrValue(divisionKey, athlete, prByKey)?.pbSeconds)
    .filter((value): value is number => typeof value === 'number');

  return values.length ? Math.min(...values) : Number.MAX_SAFE_INTEGER;
}

function isTeamEntry(entry: HyresultRaceTable['entries'][number]): boolean {
  return getEntryAthletes(entry).length > 1 || entry.athleteName.includes(',');
}

function formatWaveText(value: string | undefined, language: 'en' | 'zh'): string {
  const text = `${value ?? ''}`.trim();
  if (!text || language !== 'zh') return text;

  return text.replace(/^(Mo|Tu|We|Th|Fr|Sa|Su)\b/, (day) => ({
    Mo: '周一',
    Tu: '周二',
    We: '周三',
    Th: '周四',
    Fr: '周五',
    Sa: '周六',
    Su: '周日',
  }[day] ?? day));
}

function splitWaveText(value: string | undefined, language: 'en' | 'zh'): { day?: string; time?: string } {
  const text = formatWaveText(value, language);
  const match = text.match(/^(.+?)\s+(\d{1,2}:\d{2})$/);
  if (!match) return { day: text || undefined };

  return {
    day: match[1],
    time: match[2],
  };
}

function getEventYear(event: Pick<HyresultEventSummary, 'dateLabel' | 'slug'>): number | null {
  const yearMatch = `${event.dateLabel} ${event.slug}`.match(/\b(20\d{2})\b/);
  if (!yearMatch) return null;

  return Number.parseInt(yearMatch[1], 10);
}

function monthIndex(value: string | undefined): number | null {
  const key = `${value ?? ''}`.slice(0, 3).toLowerCase();
  return key in monthIndexes ? monthIndexes[key] : null;
}

function getEventEndDate(event: Pick<HyresultEventSummary, 'dateLabel' | 'slug'>): Date | null {
  const year = getEventYear(event);
  if (!year) return null;

  const label = event.dateLabel.replace(/\s+/g, ' ').trim();
  const twoMonthRange = label.match(/\b([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:,\s*\d{4})?\s*[–-]\s*([A-Za-z]{3,9})\.?\s+(\d{1,2})/);
  if (twoMonthRange) {
    const startMonth = monthIndex(twoMonthRange[1]);
    const endMonth = monthIndex(twoMonthRange[3]);
    if (startMonth === null || endMonth === null) return null;

    const endYear = endMonth < startMonth ? year + 1 : year;
    return new Date(endYear, endMonth, Number.parseInt(twoMonthRange[4], 10), 23, 59, 59, 999);
  }

  const sameMonthRange = label.match(/\b([A-Za-z]{3,9})\.?\s+(\d{1,2})\s*[–-]\s*(\d{1,2})/);
  if (sameMonthRange) {
    const endMonth = monthIndex(sameMonthRange[1]);
    if (endMonth === null) return null;

    return new Date(year, endMonth, Number.parseInt(sameMonthRange[3], 10), 23, 59, 59, 999);
  }

  const singleDate = label.match(/\b([A-Za-z]{3,9})\.?\s+(\d{1,2})/);
  if (singleDate) {
    const endMonth = monthIndex(singleDate[1]);
    if (endMonth === null) return null;

    return new Date(year, endMonth, Number.parseInt(singleDate[2], 10), 23, 59, 59, 999);
  }

  return null;
}

function hasEventFinished(event: HyresultEventDetail | null, today: Date): boolean {
  if (!event) return false;
  if (event.isLive) return false;

  const normalizedStatus = `${event.status ?? ''}`.toLowerCase();
  if (/\blive\b|in \d+ days?|tomorrow|today/.test(normalizedStatus)) return false;

  const endDate = getEventEndDate(event);
  if (!endDate) return true;

  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return endDate < startOfToday;
}

const HyresultEventsPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { eventSlug, tableKind, divisionKey } = useParams<{
    eventSlug?: string;
    tableKind?: string;
    divisionKey?: string;
  }>();
  const { t, language } = useLanguage();
  const selectedKind: HyresultRaceTableKind | null = tableKind === 'starters' || tableKind === 'results' ? tableKind : null;
  const isTablePage = Boolean(eventSlug && selectedKind && divisionKey);
  const today = useMemo(() => new Date(), []);
  const currentFilterDate = useMemo(() => getCurrentEventFilterDate(), []);
  const initialEventFilters = useMemo(() => readEventFiltersFromSearch(location.search, currentFilterDate), [currentFilterDate, location.search]);
  const routeAgeGroupFilter = useMemo(() => readAgeGroupFilterFromSearch(location.search), [location.search]);
  const [isOffline, setIsOffline] = useState(() => !navigator.onLine);
  const [error, setError] = useState<string | null>(null);
  const [year, setYear] = useState(initialEventFilters.year);
  const [month, setMonth] = useState(initialEventFilters.month);
  const [region, setRegion] = useState(initialEventFilters.region);
  const [nation, setNation] = useState(initialEventFilters.nation);
  const [events, setEvents] = useState<HyresultEventSummary[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [eventDetail, setEventDetail] = useState<HyresultEventDetail | null>(() => (
    eventSlug ? readTimedCache<HyresultEventDetail>(eventDetailCacheKey(eventSlug)) : null
  ));
  const [detailLoading, setDetailLoading] = useState(false);
  const [raceTable, setRaceTable] = useState<HyresultRaceTable | null>(() => {
    if (!eventSlug || !divisionKey || !selectedKind) return null;

    const cachedRouteTable = readRaceRouteTableCache(eventSlug, divisionKey, selectedKind);
    if (cachedRouteTable) return cachedRouteTable;

    const cachedDetail = readTimedCache<HyresultEventDetail>(eventDetailCacheKey(eventSlug));
    const cachedDivision = cachedDetail?.divisions.find((division) => division.key === divisionKey);
    const cachedTableUrl = selectedKind === 'starters'
      ? cachedDivision?.starterUrl
      : hasEventFinished(cachedDetail ?? null, today)
        ? cachedDivision?.rankingUrl
        : undefined;

    return cachedTableUrl ? readRaceTableCache(cachedTableUrl, selectedKind) : null;
  });
  const [tableLoading, setTableLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [ageGroupFilter, setAgeGroupFilter] = useState(routeAgeGroupFilter);
  const [starterPrByKey, setStarterPrByKey] = useState<Record<string, StarterPrValue>>({});
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const starterPrByKeyRef = useRef<Record<string, StarterPrValue>>({});
  const starterPrPendingRef = useRef<Set<string>>(new Set());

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
    starterPrByKeyRef.current = starterPrByKey;
  }, [starterPrByKey]);

  useLayoutEffect(() => {
    if (eventSlug) return;

    const nextFilters = readEventFiltersFromSearch(location.search, currentFilterDate);
    setYear(nextFilters.year);
    setMonth(nextFilters.month);
    setRegion(nextFilters.region);
    setNation(nextFilters.nation);
  }, [currentFilterDate, eventSlug, location.search]);

  const loadEvents = useCallback(async (forceRefresh = false) => {
    if (!forceRefresh) {
      const cachedEvents = readTimedCache<HyresultEventSummary[]>(eventsCacheKey(year, month));
      if (cachedEvents) {
        setEvents(cachedEvents);
        setError(null);
        return;
      }

      if (month === ALL_VALUE) {
        const cachedByMonth = monthOptions.map((option) => readTimedCache<HyresultEventSummary[]>(eventsCacheKey(year, option.value)));
        if (cachedByMonth.every((value): value is HyresultEventSummary[] => Boolean(value))) {
          const combinedEvents = dedupeEventsBySlug(cachedByMonth.flat());
          setEvents(combinedEvents);
          writeTimedCache(eventsCacheKey(year, month), combinedEvents);
          setError(null);
          return;
        }
      }
    }

    if (isOffline) {
      setError(t('results.events.offline'));
      return;
    }

    const parsedYear = Number.parseInt(year, 10);
    const selectedMonths = month === ALL_VALUE ? monthOptions.map((option) => option.value) : [month];
    const parsedMonths = selectedMonths.map((value) => Number.parseInt(value, 10));
    if (!Number.isFinite(parsedYear) || parsedMonths.some((value) => !Number.isFinite(value))) return;

    setEventsLoading(true);
    setError(null);
    try {
      const monthlyEvents = await Promise.all(selectedMonths.map(async (monthValue, index) => {
        if (!forceRefresh) {
          const cachedMonthEvents = readTimedCache<HyresultEventSummary[]>(eventsCacheKey(year, monthValue));
          if (cachedMonthEvents) return cachedMonthEvents;
        }

        const fetchedEvents = await fetchHyresultEvents(parsedYear, parsedMonths[index]);
        writeTimedCache(eventsCacheKey(year, monthValue), fetchedEvents);
        return fetchedEvents;
      }));
      const nextEvents = dedupeEventsBySlug(monthlyEvents.flat());
      setEvents(nextEvents);
      writeTimedCache(eventsCacheKey(year, month), nextEvents);
    } catch {
      setError(t('results.events.error.load'));
    } finally {
      setEventsLoading(false);
    }
  }, [isOffline, month, t, year]);

  const loadEventDetail = useCallback(async (slug: string, forceRefresh = false) => {
    if (!forceRefresh) {
      const cachedDetail = readTimedCache<HyresultEventDetail>(eventDetailCacheKey(slug));
      if (cachedDetail) {
        setEventDetail(cachedDetail);
        setError(null);
        return;
      }
    }

    if (isOffline) {
      setError(t('results.events.offline'));
      return;
    }

    setEventDetail(null);
    setDetailLoading(true);
    setError(null);
    try {
      const nextDetail = await fetchHyresultEventDetail(slug);
      setEventDetail(nextDetail);
      writeTimedCache(eventDetailCacheKey(slug), nextDetail);
    } catch {
      setError(t('results.events.error.detail'));
    } finally {
      setDetailLoading(false);
    }
  }, [isOffline, t]);

  const loadRaceTable = useCallback(async (tableUrl: string, kind: HyresultRaceTableKind, page = 1, append = false, forceRefresh = false) => {
    if (!append && !forceRefresh) {
      const cachedRouteTable = eventSlug && divisionKey ? readRaceRouteTableCache(eventSlug, divisionKey, kind) : null;
      const cachedTable = readRaceTableCache(tableUrl, kind)
        ?? (cachedRouteTable?.url === tableUrl ? cachedRouteTable : null);
      if (cachedTable) {
        setRaceTable(cachedTable);
        if (eventSlug && divisionKey) {
          writeRaceRouteTableCache(eventSlug, divisionKey, kind, cachedTable);
        }
        setError(null);
        return;
      }
    }

    if (isOffline) {
      setError(t('results.events.offline'));
      return;
    }

    if (append) {
      setLoadingMore(true);
    } else {
      setRaceTable(null);
      setTableLoading(true);
    }
    setError(null);
    try {
      const fetchedTable = await fetchHyresultRaceTable(tableUrl, kind, 'actual', page);
      const nextTable = { ...fetchedTable, url: tableUrl };
      setRaceTable((currentTable) => {
        const baseTable = append && currentTable?.kind === kind && currentTable.url === tableUrl
          ? currentTable
          : append
            ? readRaceTableCache(tableUrl, kind)
            : null;

        if (!append || !baseTable) {
          writeRaceTableCache(tableUrl, kind, nextTable);
          if (eventSlug && divisionKey) {
            writeRaceRouteTableCache(eventSlug, divisionKey, kind, nextTable);
          }
          return nextTable;
        }

        const seenEntries = new Set(baseTable.entries.map((entry, index) => entryKey(entry, index)));
        const appendedEntries = nextTable.entries.filter((entry, index) => !seenEntries.has(entryKey(entry, index)));
        const mergedTable = {
          ...nextTable,
          entries: [...baseTable.entries, ...appendedEntries],
          updatedAt: nextTable.updatedAt,
        };
        writeRaceTableCache(tableUrl, kind, mergedTable);
        if (eventSlug && divisionKey) {
          writeRaceRouteTableCache(eventSlug, divisionKey, kind, mergedTable);
        }
        return mergedTable;
      });
    } catch {
      setError(t('results.events.error.table'));
    } finally {
      if (append) {
        setLoadingMore(false);
      } else {
        setTableLoading(false);
      }
    }
  }, [divisionKey, eventSlug, isOffline, t]);

  useEffect(() => {
    if (eventSlug) return;
    void loadEvents();
  }, [eventSlug, loadEvents]);

  useEffect(() => {
    if (!eventSlug) {
      setRaceTable(null);
      setEventDetail(null);
      return;
    }

    void loadEventDetail(eventSlug);
  }, [eventSlug, loadEventDetail]);

  const regionOptions = useMemo(() => uniqueSorted(events.map((event) => event.region)), [events]);
  const nationOptions = useMemo(() => uniqueSorted(events.map((event) => event.country)), [events]);
  const yearOptions = useMemo(() => buildYearOptions(today.getFullYear()), [today]);
  const eventHasFinished = useMemo(() => hasEventFinished(eventDetail, today), [eventDetail, today]);
  const displayDivisions = useMemo(
    () => sortEventDivisions((eventDetail?.divisions ?? []).filter((division) => shouldShowEventDivision(division, eventHasFinished))),
    [eventDetail?.divisions, eventHasFinished],
  );

  const selectedDivision = useMemo(() => {
    if (!divisionKey) return null;
    return displayDivisions.find((division) => division.key === divisionKey) ?? null;
  }, [displayDivisions, divisionKey]);

  const routeCachedRaceTable = useMemo(() => (
    eventSlug && divisionKey && selectedKind ? readRaceRouteTableCache(eventSlug, divisionKey, selectedKind) : null
  ), [divisionKey, eventSlug, selectedKind]);
  const selectedTableUrl = selectedKind === 'starters'
    ? selectedDivision?.starterUrl ?? (!eventDetail ? routeCachedRaceTable?.url : undefined)
    : eventHasFinished
      ? selectedDivision?.rankingUrl ?? (!eventDetail ? routeCachedRaceTable?.url : undefined)
      : !eventDetail && routeCachedRaceTable?.kind === 'results'
        ? routeCachedRaceTable.url
        : undefined;
  const eventFilterSearch = useMemo(() => buildEventFilterSearch({
    year,
    month,
    region,
    nation,
  }), [month, nation, region, year]);
  const visibleRaceTable = useMemo(() => {
    if (!selectedTableUrl || !selectedKind) return null;
    if (raceTable?.kind === selectedKind && raceTable.url === selectedTableUrl) return raceTable;

    return readRaceTableCache(selectedTableUrl, selectedKind)
      ?? (routeCachedRaceTable?.url === selectedTableUrl ? routeCachedRaceTable : null);
  }, [raceTable, routeCachedRaceTable, selectedKind, selectedTableUrl]);
  const selectedTableLabel = selectedDivision && selectedKind
    ? `${translateRaceText(selectedDivision.label, language, t)} · ${selectedKind === 'starters' ? t('results.events.startlist') : t('results.events.results')}`
    : '';

  useEffect(() => {
    if (eventSlug) return;

    const currentSearch = buildEventFilterSearch(readEventFiltersFromSearch(location.search, currentFilterDate));
    if (currentSearch === eventFilterSearch) return;

    navigate({
      pathname: location.pathname,
      search: eventFilterSearch,
      hash: location.hash,
    }, { replace: true });
  }, [currentFilterDate, eventFilterSearch, eventSlug, location.hash, location.pathname, location.search, navigate]);

  useEffect(() => {
    if (!isTablePage || !eventSlug || !eventDetail || selectedTableUrl) return;
    navigate({
      pathname: `/profile/hyresult/events/${eventSlug}`,
      search: eventFilterSearch,
    }, { replace: true });
  }, [eventDetail, eventFilterSearch, eventSlug, isTablePage, navigate, selectedTableUrl]);

  const displayedRaceEntries = useMemo(() => {
    const entries = visibleRaceTable?.entries ?? [];
    if (visibleRaceTable?.kind !== 'starters') return entries;
    const uniqueEntries = dedupeStarterEntries(entries);

    return uniqueEntries.slice().sort((left, right) => {
      const prDelta = getEntryPrSortSeconds(left, selectedDivision?.key, starterPrByKey) - getEntryPrSortSeconds(right, selectedDivision?.key, starterPrByKey);
      if (prDelta !== 0) return prDelta;

      const waveDelta = `${left.wave ?? ''}`.localeCompare(`${right.wave ?? ''}`);
      if (waveDelta !== 0) return waveDelta;

      return left.athleteName.localeCompare(right.athleteName);
    });
  }, [selectedDivision?.key, starterPrByKey, visibleRaceTable]);
  const ageGroupOptions = useMemo(() => buildAgeGroupOptions(displayedRaceEntries), [displayedRaceEntries]);
  const filteredRaceEntries = useMemo(() => (
    displayedRaceEntries.filter((entry) => matchesAgeGroupFilter(entry, ageGroupFilter))
  ), [ageGroupFilter, displayedRaceEntries]);

  useEffect(() => {
    setAgeGroupFilter(routeAgeGroupFilter);
  }, [routeAgeGroupFilter, selectedKind, selectedTableUrl]);

  useEffect(() => {
    if (visibleRaceTable?.kind !== 'starters' || !selectedDivision?.key) return undefined;

    let cancelled = false;
    const divisionKeyValue = selectedDivision.key;
    const pendingStarterPrs = starterPrPendingRef.current;
    const athletesByUrl = new Map<string, { name: string; url: string }>();

    visibleRaceTable.entries.forEach((entry) => {
      getEntryAthletes(entry).forEach((athlete) => {
        if (athlete.url) athletesByUrl.set(athlete.url, { name: athlete.name, url: athlete.url });
      });
    });

    const cachedUpdates: Record<string, StarterPrValue> = {};
    const missingAthletes: Array<{ name: string; url: string; key: string }> = [];

    athletesByUrl.forEach((athlete) => {
      const key = starterPrCacheKey(divisionKeyValue, athlete.url);
      if (starterPrByKeyRef.current[key] !== undefined || pendingStarterPrs.has(key)) return;

      const cached = readStarterPrCache(divisionKeyValue, athlete.url);
      if (cached !== undefined) {
        cachedUpdates[key] = cached;
        return;
      }

      pendingStarterPrs.add(key);
      missingAthletes.push({ ...athlete, key });
    });

    if (Object.keys(cachedUpdates).length > 0) {
      setStarterPrByKey((current) => {
        const next = { ...current, ...cachedUpdates };
        starterPrByKeyRef.current = next;
        return next;
      });
    }

    const loadMissingPrs = async () => {
      for (let startIndex = 0; startIndex < missingAthletes.length && !cancelled; startIndex += STARTER_PR_BATCH_SIZE) {
        const batch = missingAthletes.slice(startIndex, startIndex + STARTER_PR_BATCH_SIZE);

        await Promise.all(batch.map(async (athlete) => {
          let value: StarterPrValue = null;

          try {
            const profile = await fetchHyresultAthleteProfile(athlete.url);
            const pr = findPrForDivision(profile.personalBests, divisionKeyValue);
            if (pr) {
              value = {
                formattedPb: pr.formattedTime,
                pbSeconds: pr.timeSeconds,
              };
            }
          } catch {
            value = null;
          }

          writeStarterPrCache(divisionKeyValue, athlete.url, value);
          pendingStarterPrs.delete(athlete.key);
          if (cancelled) return;

          setStarterPrByKey((current) => {
            const next = { ...current, [athlete.key]: value };
            starterPrByKeyRef.current = next;
            return next;
          });
        }));
      }
    };

    void loadMissingPrs();

    return () => {
      cancelled = true;
      missingAthletes.forEach((athlete) => pendingStarterPrs.delete(athlete.key));
    };
  }, [selectedDivision?.key, visibleRaceTable]);

  useEffect(() => {
    if (!isTablePage || !selectedKind || !selectedTableUrl) {
      setRaceTable(null);
      return;
    }
    void loadRaceTable(selectedTableUrl, selectedKind);
  }, [isTablePage, loadRaceTable, selectedKind, selectedTableUrl]);

  useEffect(() => {
    if (selectedKind !== 'starters' || !selectedTableUrl || !visibleRaceTable?.hasMore || !visibleRaceTable.nextPage) return;
    if (tableLoading || loadingMore) return;

    void loadRaceTable(selectedTableUrl, selectedKind, visibleRaceTable.nextPage, true);
  }, [loadRaceTable, loadingMore, selectedKind, selectedTableUrl, tableLoading, visibleRaceTable?.hasMore, visibleRaceTable?.nextPage]);

  const loadMoreRaceTable = useCallback(() => {
    if (!selectedTableUrl || !selectedKind) return;
    const tableForMore = raceTable?.kind === selectedKind && raceTable.url === selectedTableUrl ? raceTable : visibleRaceTable;
    if (tableLoading || loadingMore || !tableForMore?.hasMore || !tableForMore.nextPage) return;

    void loadRaceTable(selectedTableUrl, selectedKind, tableForMore.nextPage, true);
  }, [loadRaceTable, loadingMore, raceTable, selectedKind, selectedTableUrl, tableLoading, visibleRaceTable]);

  useEffect(() => {
    const node = loadMoreRef.current;
    if (!node || selectedKind !== 'results' || !visibleRaceTable?.hasMore) return undefined;

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        loadMoreRaceTable();
      }
    }, {
      rootMargin: '480px 0px',
    });
    observer.observe(node);

    return () => observer.disconnect();
  }, [loadMoreRaceTable, selectedKind, visibleRaceTable?.hasMore]);

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const matchesRegion = region === ALL_VALUE || event.region === region;
      const matchesNation = nation === ALL_VALUE || event.country === nation;
      return matchesRegion && matchesNation;
    });
  }, [events, nation, region]);

  const handleBottomNavChange = (tab: TabType) => {
    if (tab === 'results') {
      navigate('/profile/hyresult');
      return;
    }

    navigate('/', { state: { tab } });
  };

  const updateEventFilters = useCallback((nextValues: Partial<EventFilterState>) => {
    const nextFilters = {
      year,
      month,
      region,
      nation,
      ...nextValues,
    };

    setYear(nextFilters.year);
    setMonth(nextFilters.month);
    setRegion(nextFilters.region);
    setNation(nextFilters.nation);

    if (eventSlug) return;

    navigate({
      pathname: location.pathname,
      search: buildEventFilterSearch(nextFilters),
      hash: location.hash,
    }, { replace: true });
  }, [eventSlug, location.hash, location.pathname, month, nation, navigate, region, year]);

  const openTable = (division: HyresultEventDivision, kind: HyresultRaceTableKind) => {
    const url = kind === 'starters' ? division.starterUrl : division.rankingUrl;
    if (!url || !eventSlug) return;

    navigate({
      pathname: `/profile/hyresult/events/${eventSlug}/${kind}/${encodeURIComponent(division.key)}`,
      search: eventFilterSearch,
    });
  };

  const openAthlete = (athlete: { name: string; url: string }, entry: HyresultRaceTable['entries'][number]) => {
    const athleteSlug = getAthleteSlugFromUrl(athlete.url);
    if (!athleteSlug) return;

    navigate(`/profile/hyresult/athlete/${encodeURIComponent(athleteSlug)}`, {
      state: {
        athleteName: athlete.name,
        athleteUrl: athlete.url,
        nationality: entry.countryName,
        returnTo: `${location.pathname}${location.search}${location.hash}`,
      },
    });
  };

  const handleAgeGroupFilterChange = (nextValue: string) => {
    setAgeGroupFilter(nextValue);

    const params = new URLSearchParams(location.search);
    if (nextValue === ALL_VALUE) {
      params.delete(AGE_GROUP_QUERY_PARAM);
    } else {
      params.set(AGE_GROUP_QUERY_PARAM, nextValue);
    }

    const nextSearch = params.toString();
    navigate({
      pathname: location.pathname,
      search: nextSearch ? `?${nextSearch}` : '',
      hash: location.hash,
    }, { replace: true });
  };

  const isDetail = Boolean(eventSlug);
  const backPath = isTablePage && eventSlug
    ? `/profile/hyresult/events/${eventSlug}${eventFilterSearch}`
    : isDetail
      ? `/profile/hyresult/events${eventFilterSearch}`
      : '/profile/hyresult';

  return (
    <div className="min-h-[100dvh] px-4 pb-24 pt-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="ghost"
              className="h-10 rounded-full px-3"
              onClick={() => navigate(backPath)}
            >
              <ArrowLeft className="h-4 w-4" />
              {t('common.back')}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-full gap-2 px-4"
              disabled={eventsLoading || detailLoading || tableLoading}
              onClick={() => {
                if (eventSlug) {
                  void loadEventDetail(eventSlug, true);
                  if (isTablePage && selectedKind && selectedTableUrl) void loadRaceTable(selectedTableUrl, selectedKind, 1, false, true);
                  return;
                }
                void loadEvents(true);
              }}
            >
              <RefreshCw className={eventsLoading || detailLoading || tableLoading ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
              {t('results.rankings.refresh')}
            </Button>
          </div>
          <div className="min-w-0">
            <h1 className="font-heading text-3xl text-foreground">
              {eventDetail ? translateHyresultLocationText(eventDetail.name, language) : t('results.events.title')}
            </h1>
            {eventDetail && (
              <div className="mt-1 text-sm text-muted-foreground">
                {[formatRelativeEventDateLabel(eventDetail.dateLabel, language), translateHyresultLocationText(eventDetail.address, language)].filter(Boolean).join(' · ')}
              </div>
            )}
          </div>
        </div>

        {error && (
          <Alert variant="destructive" className="border-destructive/40 bg-destructive/5">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>{t('results.error.title')}</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {isOffline && (
          <Alert className="border-border/60 bg-secondary/30">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>{t('results.events.offline')}</AlertTitle>
          </Alert>
        )}

        {!isDetail ? (
          <>
            <section className="gradient-card rounded-3xl border border-border/50 p-5 shadow-card">
              <div className="grid gap-3 md:grid-cols-[130px_150px_150px_150px_auto]">
                <Select value={year} onValueChange={(value) => updateEventFilters({ year: value })}>
                  <SelectTrigger className="h-11 border-border/50 bg-background/60" aria-label={t('results.events.year')}>
                    <SelectValue>{formatYearOption(year, language)}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {yearOptions.map((option) => (
                      <SelectItem key={option} value={option}>{formatYearOption(option, language)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={month} onValueChange={(value) => updateEventFilters({ month: value })}>
                  <SelectTrigger className="h-11 border-border/50 bg-background/60">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_VALUE}>{t('results.events.allMonths')}</SelectItem>
                    {monthOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>{language === 'zh' ? option.zh : option.en}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={region} onValueChange={(value) => updateEventFilters({ region: value })}>
                  <SelectTrigger className="h-11 border-border/50 bg-background/60">
                    <SelectValue placeholder={t('results.events.region')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_VALUE}>{t('results.events.allRegions')}</SelectItem>
                    {regionOptions.map((option) => (
                      <SelectItem key={option} value={option}>{translateHyresultLocationName(option, language)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={nation} onValueChange={(value) => updateEventFilters({ nation: value })}>
                  <SelectTrigger className="h-11 border-border/50 bg-background/60">
                    <SelectValue placeholder={t('results.events.nation')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_VALUE}>{t('results.events.allNations')}</SelectItem>
                    {nationOptions.map((option) => (
                      <SelectItem key={option} value={option}>{translateHyresultLocationName(option, language)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button type="button" variant="hero" className="h-11 min-w-28" disabled={eventsLoading || isOffline} onClick={() => void loadEvents()}>
                  {eventsLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                  {t('results.events.load')}
                </Button>
              </div>
            </section>

            {filteredEvents.length > 0 ? (
              <section className="grid gap-4 md:grid-cols-2">
                {filteredEvents.map((event) => (
                  <button
                    key={event.slug}
                    type="button"
                    className="group overflow-hidden rounded-3xl border border-border/50 bg-background/80 text-left shadow-card transition-colors hover:border-primary/40 hover:bg-secondary/20"
                    onClick={() => navigate({
                      pathname: `/profile/hyresult/events/${event.slug}`,
                      search: eventFilterSearch,
                    })}
                  >
                    <div className="grid grid-cols-[116px_minmax(0,1fr)] sm:grid-cols-[150px_minmax(0,1fr)]">
                      <div className="relative min-h-32 bg-secondary">
                        {event.imageUrl ? (
                          <img src={event.imageUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full items-center justify-center text-muted-foreground">
                            <CalendarDays className="h-8 w-8" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 space-y-3 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 text-lg font-semibold leading-tight text-foreground">{translateHyresultLocationText(event.name, language)}</div>
                          {event.isLive ? (
                            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-red-400/30 bg-red-500/10 px-2.5 py-1 text-[11px] font-bold uppercase text-red-400 shadow-sm">
                              <span className="relative flex h-2 w-2">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-70" />
                                <span className="relative inline-flex h-2 w-2 rounded-full bg-red-400" />
                              </span>
                              {formatEventStatus(event, language, t)}
                            </span>
                          ) : event.status ? (
                            <span className="inline-flex shrink-0 items-center rounded-full border border-primary/25 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary shadow-sm">
                              {formatEventStatus(event, language, t)}
                            </span>
                          ) : null}
                        </div>
                        <div className="space-y-1 text-sm text-muted-foreground">
                          <div className="font-semibold text-foreground">{formatRelativeEventDateLabel(event.dateLabel, language) || '—'}</div>
                          <div>{formatHyresultEventLocation(event, language)}</div>
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </section>
            ) : (
              <div className="rounded-2xl bg-secondary/30 p-4 text-sm text-muted-foreground">
                {eventsLoading ? t('results.events.loading') : t('results.events.empty')}
              </div>
            )}
          </>
        ) : isTablePage ? (
          <section className="space-y-3">
            <div>
              <div className="text-lg font-semibold text-foreground">
                {selectedTableLabel || (selectedKind === 'starters' ? t('results.events.startlist') : t('results.events.results'))}
              </div>
              {visibleRaceTable?.updatedAt && (
                <div className="text-sm text-muted-foreground">
                  {t('results.events.updated', { time: formatTimestamp(visibleRaceTable.updatedAt, language) })}
                </div>
              )}
            </div>

            <div className="overflow-hidden rounded-3xl border border-border/50 bg-background/80 shadow-card">
              {(tableLoading || detailLoading || (!eventDetail && eventSlug)) && !visibleRaceTable ? (
                <div className="flex items-center gap-2 p-5 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t('common.loading')}
                </div>
              ) : visibleRaceTable?.entries.length ? (
                <div>
                  {ageGroupOptions.length > 1 && (
                    <div className="border-b border-border/50 px-3 py-3 sm:px-4">
                      <Select value={ageGroupFilter} onValueChange={handleAgeGroupFilterChange}>
                        <SelectTrigger className="h-10 border-border/50 bg-background/60 text-sm sm:w-56" aria-label={t('results.events.ageGroup')}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={ALL_VALUE}>{t('results.events.allAgeGroups')}</SelectItem>
                          {ageGroupOptions.map((option) => (
                            <SelectItem key={option} value={option}>{option}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  <Table className="w-full table-fixed text-[12px] sm:text-sm">
                    <TableHeader>
                      <TableRow>
                        {visibleRaceTable.kind === 'results' ? (
                          <>
                            <TableHead className="h-auto w-[48px] whitespace-normal break-words px-2 py-3 text-xs leading-tight sm:w-24 sm:px-4">{t('results.events.overallRank')}</TableHead>
                            <TableHead className="h-auto w-[58px] whitespace-normal break-words px-2 py-3 text-xs leading-tight sm:w-28 sm:px-4">{t('results.events.ageGroupRank')}</TableHead>
                          </>
                        ) : (
                          <TableHead className="h-auto w-[72px] whitespace-normal break-words px-2 py-3 text-xs leading-tight sm:w-28 sm:px-4">{t('results.events.wave')}</TableHead>
                        )}
                        <TableHead className="h-auto px-2 py-3 text-xs leading-tight sm:px-4">{t('results.events.athlete')}</TableHead>
                        {visibleRaceTable.kind === 'starters' && (
                          <TableHead className="h-auto w-[66px] px-2 py-3 text-right text-xs leading-tight sm:w-24 sm:px-4">{t('results.events.pr')}</TableHead>
                        )}
                        <TableHead className="hidden lg:table-cell">{t('results.events.division')}</TableHead>
                        {visibleRaceTable.kind === 'results' && <TableHead className="h-auto w-[70px] px-2 py-3 text-right text-xs leading-tight sm:w-24 sm:px-4">{t('results.events.time')}</TableHead>}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredRaceEntries.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={visibleRaceTable.kind === 'results' ? 5 : 4} className="px-4 py-5 text-sm text-muted-foreground">
                            {t('results.events.noAgeGroupEntries')}
                          </TableCell>
                        </TableRow>
                      )}
                      {filteredRaceEntries.map((entry, index) => (
                        <TableRow key={entryKey(entry, index)}>
                          {visibleRaceTable.kind === 'results' ? (
                            <>
                              <TableCell className="px-2 py-3 font-medium sm:px-4">{entry.rank ?? '—'}</TableCell>
                              <TableCell className="px-2 py-3 sm:px-4">{entry.rankAgeGroup ?? '—'}</TableCell>
                            </>
                          ) : (
                            <TableCell className="px-2 py-3 leading-snug sm:px-4">
                              {splitWaveText(entry.wave, language).day ? (
                                <div className="space-y-0.5">
                                  <div className="whitespace-nowrap text-xs font-semibold text-foreground">{splitWaveText(entry.wave, language).day}</div>
                                  {splitWaveText(entry.wave, language).time && (
                                    <div className="whitespace-nowrap font-mono text-xs text-muted-foreground">{splitWaveText(entry.wave, language).time}</div>
                                  )}
                                </div>
                              ) : '—'}
                            </TableCell>
                          )}
                          <TableCell className="whitespace-normal px-2 py-3 sm:px-4">
                            <div className="flex min-w-0 items-start gap-2 text-left font-semibold text-foreground sm:gap-3">
                              {!isTeamEntry(entry) && (getHyresultFlagUrl(entry.countryCode, entry.countryName) ? (
                                <img src={getHyresultFlagUrl(entry.countryCode, entry.countryName) ?? undefined} alt={entry.countryName || entry.countryCode || ''} className="mt-0.5 h-4 w-6 shrink-0 rounded-[2px] object-cover sm:h-5 sm:w-7" />
                              ) : (
                                <div className="mt-0.5 h-4 w-6 shrink-0 rounded-[2px] bg-secondary sm:h-5 sm:w-7" />
                              ))}
                              <div className="min-w-0 whitespace-normal break-words leading-snug">
                                {getEntryAthletes(entry).map((athlete, athleteIndex) => (
                                  <div key={`${athlete.url}-${athleteIndex}`} className={athleteIndex > 0 ? 'mt-1' : undefined}>
                                    <button
                                      type="button"
                                      onClick={() => openAthlete(athlete, entry)}
                                      className="text-left font-semibold text-foreground transition-colors hover:text-primary"
                                    >
                                      {athlete.name}
                                    </button>
                                  </div>
                                ))}
                                {entry.ageGroup && (
                                  <div className="mt-1 text-[11px] font-medium leading-snug text-muted-foreground sm:text-xs">
                                    {t('results.events.ageGroup')}: {entry.ageGroup}
                                  </div>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          {visibleRaceTable.kind === 'starters' && (
                            <TableCell className="px-2 py-3 text-right font-mono text-[11px] font-semibold leading-snug sm:px-4 sm:text-xs">
                              {getEntryAthletes(entry).map((athlete, athleteIndex) => {
                                const prValue = getStarterPrValue(selectedDivision?.key, athlete, starterPrByKey);

                                return (
                                  <div key={`${athlete.url}-${athleteIndex}`} className={athleteIndex > 0 ? 'mt-1' : undefined}>
                                    {prValue?.formattedPb || '-'}
                                  </div>
                                );
                              })}
                            </TableCell>
                          )}
                          <TableCell className="hidden lg:table-cell">{translateRaceText(entry.division, language, t) || '—'}</TableCell>
                          {visibleRaceTable.kind === 'results' && (
                            <TableCell className="px-2 py-3 text-right font-mono text-xs font-semibold sm:px-4 sm:text-sm">{entry.formattedTime || '—'}</TableCell>
                          )}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  {visibleRaceTable.hasMore && (
                    <div ref={loadMoreRef} className="flex min-h-16 items-center justify-center p-4 text-sm text-muted-foreground">
                      {loadingMore && (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          {t('common.loading')}
                        </>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-5 text-sm text-muted-foreground">
                  {selectedTableUrl ? t('results.events.noEntries') : t('results.events.divisionsUnavailable')}
                </div>
              )}
            </div>
          </section>
        ) : (
          <>
            {eventDetail?.imageUrl && (
              <div className="h-44 overflow-hidden rounded-3xl border border-border/50 bg-secondary shadow-card sm:h-56">
                <img src={eventDetail.imageUrl} alt="" className="h-full w-full object-cover" />
              </div>
            )}

            {displayDivisions.length ? (
              <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {displayDivisions.map((division) => {
                  const showStarterData = hasVisibleStarterData(division);
                  const showResultData = hasVisibleResultData(division, eventHasFinished);

                  return (
                    <div key={division.key} className="gradient-card rounded-3xl border border-border/50 p-5 shadow-card">
                      <div className="text-lg font-semibold text-foreground">{translateRaceText(division.label, language, t)}</div>
                      <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted-foreground">
                        {showStarterData && typeof division.starterCount === 'number' && <span>{t('results.events.entries', { n: division.starterCount })}</span>}
                        {showResultData && typeof division.resultCount === 'number' && <span>{t('results.events.resultEntries', { n: division.resultCount })}</span>}
                      </div>
                      <div className="mt-4 flex flex-wrap gap-3">
                        {showStarterData && (
                          <Button type="button" variant="outline" className="h-10 rounded-full px-4" onClick={() => openTable(division, 'starters')}>
                            <Users className="h-4 w-4" />
                            {t('results.events.startlist')}
                          </Button>
                        )}
                        {showResultData && (
                          <Button type="button" variant="outline" className="h-10 rounded-full px-4" onClick={() => openTable(division, 'results')}>
                            <CalendarDays className="h-4 w-4" />
                            {t('results.events.results')}
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </section>
            ) : (
              <div className="rounded-2xl bg-secondary/30 p-4 text-sm text-muted-foreground">
                {detailLoading ? t('common.loading') : translateEventMessage(eventDetail?.message, language, t) || t('results.events.divisionsUnavailable')}
              </div>
            )}
          </>
        )}
      </div>

      <BottomNav activeTab="results" onTabChange={handleBottomNavChange} />
    </div>
  );
};

export default HyresultEventsPage;
