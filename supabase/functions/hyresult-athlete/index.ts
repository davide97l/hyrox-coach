import { pinyin } from 'npm:pinyin';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

type MetricStat = {
  time?: number;
  rank?: number;
  n_total?: number;
  topPercent?: number;
};

type RaceResultStats = {
  metricStats: {
    total?: MetricStat;
    runs?: MetricStat;
    workouts?: MetricStat;
    roxzone?: MetricStat;
  };
  stationStats: {
    w1?: MetricStat;
    w2?: MetricStat;
    w3?: MetricStat;
    w4?: MetricStat;
    w5?: MetricStat;
    w6?: MetricStat;
    w7?: MetricStat;
    w8?: MetricStat;
  };
};

type RaceRecord = {
  idp: string;
  athlete_name: string;
  name: string;
  division: string;
  gender: string;
  dg?: string | null;
  championship?: string | null;
  location: string;
  loc?: string | null;
  code?: string | null;
  agegroup?: string | null;
  yob?: number | null;
  season?: number | null;
  date_start?: string | null;
  date_end?: string | null;
  t_total?: number | null;
  rank?: number | null;
  rank_ag?: number | null;
  t_r1?: number | null;
  t_r2?: number | null;
  t_r3?: number | null;
  t_r4?: number | null;
  t_r5?: number | null;
  t_r6?: number | null;
  t_r7?: number | null;
  t_r8?: number | null;
  t_w1?: number | null;
  t_w2?: number | null;
  t_w3?: number | null;
  t_w4?: number | null;
  t_w5?: number | null;
  t_w6?: number | null;
  t_w7?: number | null;
  t_w8?: number | null;
  t_ra?: number | null;
  t_wa?: number | null;
  t_rx?: number | null;
};

type PartnerRecord = {
  name: string;
  slug?: string | null;
  nation?: string | null;
  idp?: string | null;
  races?: number | null;
};

type SearchCandidate = {
  name: string;
  slug: string;
  url: string;
  nationality?: string;
  summary?: string;
  races: number;
  divisions: number;
  seasons: number;
  partners: number;
};

type PersonalBest = {
  division: string;
  gender: string;
  timeSeconds: number;
  formattedTime: string;
  location: string;
  year?: number;
  rank?: number | null;
  ageGroup?: string | null;
  resultUrl: string;
};

type SplitStat = {
  key: string;
  label: string;
  kind: 'run' | 'station';
  fastest?: number;
  average?: number;
  slowest?: number;
};

type AthleteProfile = {
  name: string;
  slug: string;
  url: string;
  nationality?: string;
  summary?: string;
  races: number;
  divisions: number;
  seasons: number;
  partners: number;
  personalBests: PersonalBest[];
  splitStats: SplitStat[];
  recentRaces: RaceRecord[];
  knownPartners?: string[];
  averageSoloStationSplits?: Record<string, number>;
  bestOpenPbSeconds?: number;
  bestProPbSeconds?: number;
};

type RankingGender = 'men' | 'women' | 'mixed';

type RankingDivisionOption = {
  slug: string;
  division: string;
  gender: RankingGender;
  label: string;
  url: string;
};

type RankingEntry = {
  rank: number;
  athleteName: string;
  athleteUrl: string;
  eventName?: string;
  eventUrl?: string;
  resultUrl?: string;
  countryCode?: string;
  countryName?: string;
  formattedTime?: string;
  timeSeconds?: number;
};

type RankingTable = {
  slug: string;
  division: string;
  gender: RankingGender;
  label: string;
  url: string;
  entries: RankingEntry[];
  updatedAt: string;
};

const HYRESULT_BASE_URL = 'https://www.hyresult.com';
const DDG_HTML_URL = 'https://html.duckduckgo.com/html/';

const splitDefinitions: Array<{ key: keyof RaceRecord; label: string; kind: 'run' | 'station' }> = [
  { key: 't_r1', label: 'Run 1', kind: 'run' },
  { key: 't_w1', label: 'Ski Erg', kind: 'station' },
  { key: 't_r2', label: 'Run 2', kind: 'run' },
  { key: 't_w2', label: 'Sled Push', kind: 'station' },
  { key: 't_r3', label: 'Run 3', kind: 'run' },
  { key: 't_w3', label: 'Sled Pull', kind: 'station' },
  { key: 't_r4', label: 'Run 4', kind: 'run' },
  { key: 't_w4', label: 'Burpee Broad Jump', kind: 'station' },
  { key: 't_r5', label: 'Run 5', kind: 'run' },
  { key: 't_w5', label: 'Row', kind: 'station' },
  { key: 't_r6', label: 'Run 6', kind: 'run' },
  { key: 't_w6', label: 'Farmers Carry', kind: 'station' },
  { key: 't_r7', label: 'Run 7', kind: 'run' },
  { key: 't_w7', label: 'Sandbag Lunges', kind: 'station' },
  { key: 't_r8', label: 'Run 8', kind: 'run' },
  { key: 't_w8', label: 'Wall Balls', kind: 'station' },
];

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders },
  });
}

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function slugifyName(name: string): string {
  const transliterated = pinyin(name, { style: 'normal' })
    .flat()
    .join(' ');

  return transliterated
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

function tokenizeName(name: string): string[] {
  const slug = slugifyName(name);
  return slug ? slug.split('-').filter(Boolean) : [];
}

function buildNameVariants(name: string): string[] {
  const tokens = tokenizeName(name);
  if (tokens.length === 0) return [];

  const variants = new Set<string>([tokens.join(' ')]);
  if (tokens.length > 1) {
    variants.add(tokens.slice().reverse().join(' '));
  }

  return Array.from(variants);
}

function calculateCandidateScore(queryName: string, candidate: SearchCandidate): number {
  const queryTokens = tokenizeName(queryName);
  const candidateTokens = tokenizeName(candidate.name);

  if (queryTokens.length === 0 || candidateTokens.length === 0) {
    return candidate.races;
  }

  const queryVariantSet = new Set(buildNameVariants(queryName));
  const candidateName = candidateTokens.join(' ');

  if (queryVariantSet.has(candidateName)) {
    const isInvertedMatch = candidateName !== queryTokens.join(' ');
    return (isInvertedMatch ? 95_000 : 100_000) + candidate.races;
  }

  const queryTokenSet = new Set(queryTokens);
  const candidateTokenSet = new Set(candidateTokens);
  const matchingTokens = queryTokens.filter((token) => candidateTokenSet.has(token)).length;
  const containsAllQueryTokens = queryTokens.every((token) => candidateTokenSet.has(token));
  const startsWithQuery = candidateTokens[0] === queryTokens[0];
  const queryAppearsContiguously = candidateName.includes(queryTokens.join(' '));
  const lengthPenalty = Math.abs(candidateTokens.length - queryTokens.length) * 40;
  const extraPenalty = Math.max(0, candidateTokenSet.size - queryTokenSet.size) * 10;

  return (
    (containsAllQueryTokens ? 50_000 : 0)
    + (queryAppearsContiguously ? 4_000 : 0)
    + (startsWithQuery ? 500 : 0)
    + (matchingTokens * 1_200)
    + candidate.races
    - lengthPenalty
    - extraPenalty
  );
}

function formatSeconds(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }

  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function parseDurationToSeconds(value?: string | null): number | undefined {
  const normalized = `${value ?? ''}`.trim();
  if (!normalized) return undefined;

  const parts = normalized.split(':').map((part) => Number.parseInt(part, 10));
  if (parts.some((part) => !Number.isFinite(part))) return undefined;

  if (parts.length === 2) {
    return (parts[0] * 60) + parts[1];
  }

  if (parts.length === 3) {
    return (parts[0] * 3600) + (parts[1] * 60) + parts[2];
  }

  return undefined;
}

function getYear(date?: string | null): number | undefined {
  if (!date) return undefined;
  const year = Number.parseInt(date.slice(0, 4), 10);
  return Number.isFinite(year) ? year : undefined;
}

function extractLdJson(html: string): Record<string, unknown> | null {
  const match = html.match(/<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/s);
  if (!match) return null;

  try {
    return JSON.parse(match[1]) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function extractSummary(html: string): string | undefined {
  const match = html.match(/<div class="text-xs md:text-sm lg:text-base text-muted-foreground">([^<]+)<\/div>/);
  return match ? decodeHtmlEntities(match[1]).replace(/\s+/g, ' ').trim() : undefined;
}

function stripHtml(value: string): string {
  return decodeHtmlEntities(value.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function parseRankingGender(value: string): RankingGender {
  if (value === 'women' || value === 'mixed') return value;
  return 'men';
}

function formatRankingDivisionLabel(value: string): string {
  const normalized = value
    .split('-')
    .filter(Boolean)
    .map((segment) => segment.toUpperCase() === 'HYROX'
      ? 'HYROX'
      : `${segment.slice(0, 1).toUpperCase()}${segment.slice(1)}`)
    .join(' ')
    .replace(/\bPro\b/g, 'PRO')
    .replace(/\bElite\b/g, 'ELITE')
    .replace(/\bAdaptive\b/g, 'ADAPTIVE');

  return normalized || 'HYROX';
}

function buildRankingDivisionOption(slug: string): RankingDivisionOption | null {
  const normalizedSlug = `${slug}`.trim().toLowerCase();
  const match = normalizedSlug.match(/^(.*)-(men|women|mixed)$/);
  if (!match) return null;

  const divisionSlug = match[1];
  const gender = parseRankingGender(match[2]);
  const division = formatRankingDivisionLabel(divisionSlug);
  const genderLabel = gender === 'mixed'
    ? 'Mixed'
    : gender === 'women'
      ? 'Women'
      : 'Men';

  return {
    slug: normalizedSlug,
    division,
    gender,
    label: `${division} ${genderLabel}`,
    url: `${HYRESULT_BASE_URL}/rankings/alltime/${normalizedSlug}`,
  };
}

function extractRankingOptions(html: string): RankingDivisionOption[] {
  const slugs = Array.from(
    html.matchAll(/href="\/rankings\/alltime\/([a-z0-9-]+)"/g),
    (match) => match[1],
  );

  const options = new Map<string, RankingDivisionOption>();

  for (const slug of slugs) {
    const option = buildRankingDivisionOption(slug);
    if (!option || options.has(option.slug)) continue;
    if (option.slug.includes('pro')) continue;
    options.set(option.slug, option);
  }

  return Array.from(options.values());
}

function parseRankFromCells(cells: string[], athleteCellIndex: number): number | undefined {
  for (let index = athleteCellIndex - 1; index >= 0; index -= 1) {
    const text = stripHtml(cells[index]);
    if (/^\d+$/.test(text)) {
      return Number.parseInt(text, 10);
    }
  }

  return undefined;
}

function extractFlagInfo(html: string): { countryCode?: string; countryName?: string } {
  const codeMatch = html.match(/https:\/\/cdn\.hyresult\.com\/flags\/([^\/?"']+)\.svg(?:\?[^"']*)?/i)
    ?? html.match(/\/flags\/([^\/?"']+)\.svg(?:\?[^"']*)?/i)
    ?? html.match(/data-src="https:\/\/cdn\.hyresult\.com\/flags\/([^\/?"']+)\.svg(?:\?[^"']*)?/i);

  const countryName = html.match(/\balt="([^"]+)"/i)?.[1]
    ?? html.match(/\btitle="([^"]+)"/i)?.[1];

  return {
    countryCode: codeMatch?.[1]?.toLowerCase(),
    countryName,
  };
}

function extractSerializedResultTimes(html: string): Map<string, string> {
  const resultTimes = new Map<string, string>();
  const resultMatches = Array.from(html.matchAll(/\/result\/([A-Za-z0-9]+)/g));

  for (const match of resultMatches) {
    const resultId = match[1];
    if (!resultId || resultTimes.has(resultId) || match.index === undefined) continue;

    const snippetStart = Math.max(0, match.index - 1200);
    const snippet = html.slice(snippetStart, match.index + 200);
    const timeMatches = Array.from(
      snippet.matchAll(/children\\?":\\?"(\d{1,2}:\d{2}(?::\d{2})?)\\?"/g),
      (timeMatch) => timeMatch[1],
    );
    const timeText = timeMatches.at(-1);
    if (timeText) {
      resultTimes.set(resultId, timeText);
    }
  }

  return resultTimes;
}

function extractSerializedTimeForAthletes(html: string, athleteNames: string[], rank: number): string | undefined {
  if (athleteNames.length === 0) return undefined;

  const escapedAthleteNames = athleteNames.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const rankPattern = new RegExp(`children\\?":${rank}(?!\\d)`);
  const timePattern = /children\\?":\\?"(\d{1,2}:\d{2}(?::\d{2})?)\\?"/g;

  for (const namePattern of escapedAthleteNames) {
    const nameMatcher = new RegExp(namePattern, 'g');

    for (const match of html.matchAll(nameMatcher)) {
      if (match.index === undefined) continue;

      const snippetStart = Math.max(0, match.index - 1400);
      const snippet = html.slice(snippetStart, match.index + 1400);
      const containsAllNames = escapedAthleteNames.every((candidate) => new RegExp(candidate).test(snippet));
      if (!containsAllNames || !rankPattern.test(snippet)) continue;

      const timeMatches = Array.from(snippet.matchAll(timePattern), (timeMatch) => timeMatch[1]);
      const timeText = timeMatches.at(-1);
      if (timeText) {
        return timeText;
      }
    }
  }

  return undefined;
}

function parseRankingEntries(html: string): RankingEntry[] {
  const rows = Array.from(html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi), (match) => match[1]);
  const entries: RankingEntry[] = [];
  const serializedResultTimes = extractSerializedResultTimes(html);

  for (const row of rows) {
    if (!row.includes('/athlete/')) continue;

    const cells = Array.from(row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi), (match) => match[1]);
    const athleteCellIndex = cells.findIndex((cell) => cell.includes('/athlete/'));
    if (athleteCellIndex === -1) continue;

    const athleteCell = cells[athleteCellIndex];
    const athleteMatches = Array.from(
      athleteCell.matchAll(/href="(\/athlete\/[^"#?]+)"[^>]*>([^<]+)<\/a>/gi),
      (match) => ({
        path: match[1],
        name: stripHtml(match[2]),
      }),
    ).filter((match) => match.name.length > 0);
    if (athleteMatches.length === 0) continue;

    const rank = parseRankFromCells(cells, athleteCellIndex);
    if (!rank) continue;

    const athleteName = athleteMatches.map((match) => match.name).join(', ');
    const athleteUrl = `${HYRESULT_BASE_URL}${athleteMatches[0].path}`;
    const flagInfo = extractFlagInfo(athleteCell);

    const eventCell = cells[athleteCellIndex + 1];
    const eventMatch = eventCell?.match(/href="(\/event\/[^"#?]+)"[^>]*>([^<]+)<\/a>/i);
    const timeCell = cells.slice(athleteCellIndex + 1).find((cell) => /\b\d{1,2}:\d{2}(?::\d{2})?\b/.test(stripHtml(cell)));
    const resultMatch = row.match(/href="(\/result\/[^"#?]+)"/i);
    const resultId = resultMatch?.[1]?.split('/').pop();
    const timeCellText = timeCell ? stripHtml(timeCell).match(/\b\d{1,2}:\d{2}(?::\d{2})?\b/)?.[0] : undefined;
    const serializedTime = resultId ? serializedResultTimes.get(resultId) : undefined;
    const timeText = timeCellText ?? serializedTime ?? extractSerializedTimeForAthletes(html, athleteMatches.map((match) => match.name), rank);

    entries.push({
      rank,
      athleteName,
      athleteUrl,
      eventName: eventMatch ? stripHtml(eventMatch[2]) : undefined,
      eventUrl: eventMatch ? `${HYRESULT_BASE_URL}${eventMatch[1]}` : undefined,
      resultUrl: resultMatch ? `${HYRESULT_BASE_URL}${resultMatch[1]}` : undefined,
      countryCode: flagInfo.countryCode,
      countryName: flagInfo.countryName,
      formattedTime: timeText,
      timeSeconds: parseDurationToSeconds(timeText),
    });
  }

  return entries.sort((left, right) => left.rank - right.rank);
}

async function fetchRankingOverview(): Promise<RankingDivisionOption[]> {
  const html = await fetchHtml(`${HYRESULT_BASE_URL}/rankings/alltime`);
  return extractRankingOptions(html);
}

async function fetchRankingTable(slug: string): Promise<RankingTable> {
  const option = buildRankingDivisionOption(slug);
  if (!option) {
    throw new Error('Invalid ranking slug');
  }

  const html = await fetchHtml(option.url);
  return {
    ...option,
    entries: parseRankingEntries(html),
    updatedAt: new Date().toISOString(),
  };
}

function extractEscapedJsonArray(html: string, marker: string): string | null {
  const markerIndex = html.indexOf(marker);
  if (markerIndex === -1) return null;

  const startIndex = html.indexOf('[', markerIndex + marker.length);
  if (startIndex === -1) return null;

  let depth = 0;
  let inString = false;
  let escaping = false;

  for (let index = startIndex; index < html.length; index += 1) {
    const character = html[index];

    if (escaping) {
      escaping = false;
      continue;
    }

    if (character === '\\') {
      escaping = true;
      continue;
    }

    if (character === '"') {
      inString = !inString;
      continue;
    }

    if (inString) continue;

    if (character === '[') depth += 1;
    if (character === ']') {
      depth -= 1;
      if (depth === 0) {
        return html.slice(startIndex, index + 1);
      }
    }
  }

  return null;
}

function parseEmbeddedArray<T>(html: string, marker: string): T[] {
  const escaped = extractEscapedJsonArray(html, marker);
  if (!escaped) return [];

  const normalized = escaped
    .replace(/\\"/g, '"')
    .replace(/\\u0026/g, '&')
    .replace(/\\u003c/g, '<')
    .replace(/\\u003e/g, '>');

  try {
    const parsed = JSON.parse(normalized);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isRaceRecord(value: unknown): value is RaceRecord {
  return isObjectRecord(value)
    && typeof value.idp === 'string'
    && typeof value.division === 'string'
    && typeof value.gender === 'string'
    && typeof value.location === 'string';
}

function isPartnerRecord(value: unknown): value is PartnerRecord {
  return isObjectRecord(value) && typeof value.name === 'string';
}

function deriveSplitStats(races: RaceRecord[]): SplitStat[] {
  return splitDefinitions.map(({ key, label, kind }) => {
    const values = races
      .map((race) => race[key])
      .filter((value): value is number => typeof value === 'number' && value > 0)
      .sort((left, right) => left - right);

    if (values.length === 0) {
      return { key, label, kind };
    }

    const total = values.reduce((sum, value) => sum + value, 0);
    return {
      key,
      label,
      kind,
      fastest: values[0],
      average: Math.round(total / values.length),
      slowest: values[values.length - 1],
    };
  });
}

function derivePersonalBests(races: RaceRecord[]): PersonalBest[] {
  const byDivision = new Map<string, RaceRecord>();

  for (const race of races) {
    if (!race.t_total || race.t_total <= 0) continue;

    const key = `${race.division}__${race.gender}`;
    const current = byDivision.get(key);

    if (!current || (current.t_total ?? Number.MAX_SAFE_INTEGER) > race.t_total) {
      byDivision.set(key, race);
    }
  }

  return Array.from(byDivision.values())
    .sort((left, right) => (left.t_total ?? Number.MAX_SAFE_INTEGER) - (right.t_total ?? Number.MAX_SAFE_INTEGER))
    .map((race) => ({
      division: race.division,
      gender: race.gender,
      timeSeconds: race.t_total ?? 0,
      formattedTime: formatSeconds(race.t_total ?? 0),
      location: race.location,
      year: getYear(race.date_start),
      rank: race.rank,
      ageGroup: race.agegroup,
      resultUrl: `${HYRESULT_BASE_URL}/result/${race.idp}`,
    }));
}

function deriveAverageSoloStationSplits(races: RaceRecord[]): Record<string, number> | undefined {
  const soloRaces = races.filter((race) => race.division === 'HYROX');
  if (soloRaces.length === 0) return undefined;

  const stationKeys: Array<keyof RaceRecord> = ['t_w1', 't_w2', 't_w3', 't_w4', 't_w5', 't_w6', 't_w7', 't_w8'];
  const output: Record<string, number> = {};

  for (const key of stationKeys) {
    const values = soloRaces
      .map((race) => race[key])
      .filter((value): value is number => typeof value === 'number' && value > 0);

    if (values.length === 0) continue;
    output[key] = Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
  }

  return Object.keys(output).length > 0 ? output : undefined;
}

function deriveBestDivisionPb(races: RaceRecord[], division: string): number | undefined {
  const values = races
    .filter((race) => race.division === division && typeof race.t_total === 'number' && race.t_total > 0)
    .map((race) => race.t_total as number)
    .sort((left, right) => left - right);

  return values[0];
}

function deriveKnownPartners(partners: PartnerRecord[]): string[] | undefined {
  const names = Array.from(
    new Set(
      partners
        .map((partner) => partner.name.trim())
        .filter((name) => name.length > 0),
    ),
  );

  return names.length > 0 ? names : undefined;
}

function parseCountsFromSummary(summary?: string): Pick<SearchCandidate, 'races' | 'divisions' | 'seasons' | 'partners'> {
  const defaults = { races: 0, divisions: 0, seasons: 0, partners: 0 };
  if (!summary) return defaults;

  const races = Number(summary.match(/(\d+)\s+races?/)?.[1] ?? 0);
  const divisions = Number(summary.match(/(\d+)\s+divisions?/)?.[1] ?? 0);
  const seasons = Number(summary.match(/(\d+)\s+seasons?/)?.[1] ?? 0);
  const partners = Number(summary.match(/(\d+)\s+partners?/)?.[1] ?? 0);
  return { races, divisions, seasons, partners };
}

function buildCandidateFromProfile(profile: AthleteProfile): SearchCandidate {
  return {
    name: profile.name,
    slug: profile.slug,
    url: profile.url,
    nationality: profile.nationality,
    summary: profile.summary,
    races: profile.races,
    divisions: profile.divisions,
    seasons: profile.seasons,
    partners: profile.partners,
  };
}

async function fetchHtml(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: {
      'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
      'accept-language': 'en-US,en;q=0.9',
    },
  });

  if (!response.ok) {
    throw new Error(`Fetch failed (${response.status}) for ${url}`);
  }

  return await response.text();
}

async function fetchAthleteProfile(url: string): Promise<AthleteProfile> {
  const html = await fetchHtml(url);
  const ldJson = extractLdJson(html);
  const summary = extractSummary(html);
  const slug = url.split('/').filter(Boolean).at(-1) ?? '';
  const races = parseEmbeddedArray<unknown>(html, '\\"races\\":').filter(isRaceRecord);
  const partners = parseEmbeddedArray<unknown>(html, '\\"partners\\":').filter(isPartnerRecord);
  const counts = parseCountsFromSummary(summary);

  if (!ldJson?.name || races.length === 0) {
    throw new Error('Could not parse athlete page');
  }

  return {
    name: String(ldJson.name),
    slug,
    url,
    nationality: typeof ldJson.nationality === 'string' ? ldJson.nationality : undefined,
    summary,
    races: counts.races || races.length,
    divisions: counts.divisions || new Set(races.map((race) => `${race.division}:${race.gender}`)).size,
    seasons: counts.seasons || new Set(races.map((race) => race.season).filter(Boolean)).size,
    partners: counts.partners || partners.length,
    personalBests: derivePersonalBests(races),
    splitStats: deriveSplitStats(races),
    recentRaces: races
      .slice()
      .sort((left, right) => String(right.date_start ?? '').localeCompare(String(left.date_start ?? ''))),
    knownPartners: deriveKnownPartners(partners),
    averageSoloStationSplits: deriveAverageSoloStationSplits(races),
    bestOpenPbSeconds: deriveBestDivisionPb(races, 'HYROX'),
    bestProPbSeconds: deriveBestDivisionPb(races, 'HYROX PRO'),
  };
}

function extractMetricStat(html: string, label: string): MetricStat | undefined {
  const visibleText = decodeHtmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' '),
  );
  const idx = visibleText.indexOf(label);
  if (idx === -1) return undefined;
  const snippet = visibleText.slice(idx, idx + 240);
  const m = snippet.match(new RegExp(`${label}\\s+(?:#\\s*(\\d+)\\s+of\\s+(\\d+)\\s+)?((?:\\d+:)?\\d{1,2}:\\d{2})\\s+top\\s+([\\d.]+)%`, 'i'));
  if (!m) return undefined;
  const timeText = m[3];
  const timeParts = timeText.split(':').map((part) => Number.parseInt(part, 10));
  const time = timeParts.length === 3
    ? (timeParts[0] * 3600) + (timeParts[1] * 60) + timeParts[2]
    : (timeParts[0] * 60) + timeParts[1];
  return {
    time,
    rank: m[1] ? Number.parseInt(m[1], 10) : undefined,
    n_total: m[2] ? Number.parseInt(m[2], 10) : undefined,
    topPercent: Number.parseFloat(m[4]),
  };
}

function mergeMetricStats(preferred?: MetricStat, fallback?: MetricStat): MetricStat | undefined {
  if (!preferred && !fallback) return undefined;
  if (preferred) {
    return preferred;
  }
  return {
    time: fallback?.time,
    rank: fallback?.rank,
    n_total: fallback?.n_total,
    topPercent: fallback?.topPercent,
  };
}

/** Extract and concatenate all Next.js RSC payload segments from the HTML, with quotes unescaped. */
function extractRSCContent(html: string): string {
  const re = /self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/g;
  const parts: string[] = [];
  let m;
  while ((m = re.exec(html)) !== null) {
    parts.push(
      m[1]
        .replace(/\\"/g, '"')
        .replace(/\\n/g, ' ')
        .replace(/\\r/g, ' ')
        .replace(/\\t/g, ' ')
        .replace(/\\\\/g, '\\'),
    );
  }
  return parts.join(' ');
}

const RSC_STAT_KEYS = [
  't_total', 't_ra', 't_wa', 't_rx',
  't_w1', 't_w2', 't_w3', 't_w4', 't_w5', 't_w6', 't_w7', 't_w8',
] as const;

function parseRSCStats(rscContent: string): Map<string, MetricStat> {
  const result = new Map<string, MetricStat>();

  for (const key of RSC_STAT_KEYS) {
    let time: number | undefined;
    let rank: number | undefined;
    let numIdps: number | undefined;
    let topPercent: number | undefined;

    // Exact station summary card object: carries time / rank / total.
    const stationMatch = rscContent.match(
      new RegExp(`\\{[^{}]*"time":(\\d+)[^{}]*?(?:"rank":(\\d+)[^{}]*?)?"num_idps":(\\d+)[^{}]*"station":"${key}"[^{}]*\\}`),
    );
    if (stationMatch) {
      time = Number.parseInt(stationMatch[1], 10);
      rank = stationMatch[2] ? Number.parseInt(stationMatch[2], 10) : undefined;
      numIdps = Number.parseInt(stationMatch[3], 10);
    }

    // Exact radar/percentile object: carries station percentile for t_ra / t_w1..t_w8.
    const keyMatch = rscContent.match(
      new RegExp(`\\{"key":"${key}"[^{}]*"time":(\\d+)[^{}]*"percentile":([\\d.]+)[^{}]*\\}`),
    );
    if (keyMatch) {
      time = time ?? Number.parseInt(keyMatch[1], 10);
      topPercent = Number.parseFloat(keyMatch[2]) * 100;
    }

    // Only keep values HYRESULT actually exposes for this metric. Do not synthesize
    // ranks or percentiles from other fields; when missing, the UI should omit them.
    if (time !== undefined || topPercent !== undefined || rank !== undefined || numIdps !== undefined) {
      result.set(key, {
        time,
        rank,
        n_total: numIdps,
        topPercent,
      });
    }
  }

  return result;
}

async function fetchRaceResultStats(idp: string): Promise<RaceResultStats> {
  const resultUrl = `${HYRESULT_BASE_URL}/result/${idp}`;
  const html = await fetchHtml(resultUrl);
  const rscContent = extractRSCContent(html);
  const parsed = parseRSCStats(rscContent);

  // Merge visible rendered text with RSC payload and prefer the displayed metric text when present.
  function get(key: string, textLabel: string): MetricStat | undefined {
    return mergeMetricStats(extractMetricStat(html, textLabel), parsed.get(key));
  }

  return {
    metricStats: {
      total: get('t_total', 'Total Time'),
      runs: get('t_ra', 'Runs'),
      workouts: get('t_wa', 'Workouts'),
      roxzone: get('t_rx', 'Roxzone'),
    },
    stationStats: {
      w1: parsed.get('t_w1'),
      w2: parsed.get('t_w2'),
      w3: parsed.get('t_w3'),
      w4: parsed.get('t_w4'),
      w5: parsed.get('t_w5'),
      w6: parsed.get('t_w6'),
      w7: parsed.get('t_w7'),
      w8: parsed.get('t_w8'),
    },
  };
}

function extractCandidateUrls(html: string): string[] {
  const matches = Array.from(
    html.matchAll(/uddg=([^&"]+)/g),
    (match) => decodeURIComponent(match[1]),
  );

  const filtered = matches.filter((url) => url.startsWith(`${HYRESULT_BASE_URL}/athlete/`));
  return Array.from(new Set(filtered));
}

async function searchCandidateUrls(name: string): Promise<string[]> {
  const queries = buildNameVariants(name).flatMap((variant) => [
    `site:${HYRESULT_BASE_URL}/athlete "${variant}"`,
    `site:${HYRESULT_BASE_URL}/athlete ${variant}`,
    `site:${HYRESULT_BASE_URL} ${variant}`,
  ]);

  const urls = new Set<string>();

  for (const query of queries) {
    const searchUrl = `${DDG_HTML_URL}?q=${encodeURIComponent(query)}`;

    try {
      const searchHtml = await fetchHtml(searchUrl);
      for (const url of extractCandidateUrls(searchHtml)) {
        urls.add(url);
      }
    } catch {
      // Fall through to the next search variant.
    }

    if (urls.size >= 6) {
      break;
    }
  }

  return Array.from(urls).slice(0, 6);
}

async function searchCandidates(name: string): Promise<SearchCandidate[]> {
  const urls = await searchCandidateUrls(name);

  for (const variant of buildNameVariants(name)) {
    const guessedSlug = slugifyName(variant);
    if (guessedSlug) {
      urls.push(`${HYRESULT_BASE_URL}/athlete/${guessedSlug}`);
    }
  }

  const uniqueUrls = Array.from(new Set(urls));
  const candidates = await Promise.all(
    uniqueUrls.map(async (url) => {
      try {
        const profile = await fetchAthleteProfile(url);
        return buildCandidateFromProfile(profile);
      } catch {
        return null;
      }
    }),
  );

  return candidates
    .filter((candidate): candidate is SearchCandidate => candidate !== null)
    .sort((left, right) => {
      const scoreDelta = calculateCandidateScore(name, right) - calculateCandidateScore(name, left);
      if (scoreDelta !== 0) return scoreDelta;
      return right.races - left.races;
    })
    .slice(0, 6);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405);
  }

  try {
    const url = new URL(req.url);
    let name = url.searchParams.get('name')?.trim();
    let athleteUrl = url.searchParams.get('url')?.trim();
    let idp = url.searchParams.get('idp')?.trim();
    let rankingMode = url.searchParams.get('rankingMode')?.trim();
    let rankingSlug = url.searchParams.get('rankingSlug')?.trim();

    if (req.method === 'POST') {
      const body = await req.json().catch(() => ({})) as {
        name?: string;
        url?: string;
        idp?: string;
        rankingMode?: string;
        rankingSlug?: string;
      };
      name = body.name?.trim() ?? name;
      athleteUrl = body.url?.trim() ?? athleteUrl;
      idp = body.idp?.trim() ?? idp;
      rankingMode = body.rankingMode?.trim() ?? rankingMode;
      rankingSlug = body.rankingSlug?.trim() ?? rankingSlug;
    }

    if (rankingMode) {
      if (rankingMode === 'overview') {
        const rankingOptions = await fetchRankingOverview();
        return json({ rankingOptions });
      }

      if (rankingMode === 'detail') {
        if (!rankingSlug || !/^[a-z0-9-]+$/.test(rankingSlug)) {
          return json({ error: 'Invalid ranking slug' }, 400);
        }

        const ranking = await fetchRankingTable(rankingSlug);
        return json({ ranking });
      }

      return json({ error: 'Invalid ranking mode' }, 400);
    }

    if (idp) {
      if (!/^[A-Za-z0-9]+$/.test(idp)) {
        return json({ error: 'Invalid idp' }, 400);
      }
      const resultStats = await fetchRaceResultStats(idp);
      return json({ resultStats });
    }

    if (athleteUrl) {
      if (!athleteUrl.startsWith(`${HYRESULT_BASE_URL}/athlete/`)) {
        return json({ error: 'Invalid athlete URL' }, 400);
      }

      const profile = await fetchAthleteProfile(athleteUrl);
      return json({ profile });
    }

    if (!name) {
      return json({ error: 'Missing name query' }, 400);
    }

    const candidates = await searchCandidates(name);
    return json({ candidates });
  } catch (error) {
    console.error('[hyresult-athlete]', error);
    return json({ error: String(error) }, 500);
  }
});