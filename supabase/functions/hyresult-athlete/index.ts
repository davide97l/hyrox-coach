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

type RaceTableKind = 'starters' | 'results';
type RaceSortMode = 'actual' | 'pb';

type EventSummary = {
  slug: string;
  name: string;
  url: string;
  dateLabel: string;
  country?: string;
  region?: string;
  location?: string;
  imageUrl?: string;
  flagCode?: string;
  status?: string;
  isLive?: boolean;
};

type EventDivision = {
  key: string;
  label: string;
  starterUrl?: string;
  rankingUrl?: string;
  starterCount?: number;
  resultCount?: number;
};

type EventDetail = EventSummary & {
  address?: string;
  registerUrl?: string;
  startWavesUrl?: string;
  directionsUrl?: string;
  divisions: EventDivision[];
  message?: string;
};

type RaceTableEntry = {
  rank?: number;
  rankAgeGroup?: number;
  athleteName: string;
  athleteUrl: string;
  athletes?: Array<{
    name: string;
    url: string;
    formattedPb?: string;
    pbSeconds?: number;
  }>;
  countryCode?: string;
  countryName?: string;
  division?: string;
  ageGroup?: string;
  wave?: string;
  formattedTime?: string;
  timeSeconds?: number;
  formattedPb?: string;
  pbSeconds?: number;
  resultUrl?: string;
};

type RaceTable = {
  kind: RaceTableKind;
  url: string;
  label?: string;
  entries: RaceTableEntry[];
  updatedAt: string;
  sortMode: RaceSortMode;
  page?: number;
  hasMore?: boolean;
  nextPage?: number;
  sourceHasPb?: boolean;
};

const HYRESULT_BASE_URL = 'https://www.hyresult.com';
const HYRESULT_SEARCH_URL = 'https://www.hyresult.com/search';
const PB_ENRICH_LIMIT = 30;

const NATION_TO_COUNTRY_CODE: Record<string, { code: string; name: string }> = {
  ARG: { code: 'ar', name: 'Argentina' },
  AUS: { code: 'au', name: 'Australia' },
  AUT: { code: 'at', name: 'Austria' },
  BEL: { code: 'be', name: 'Belgium' },
  BRA: { code: 'br', name: 'Brazil' },
  CAN: { code: 'ca', name: 'Canada' },
  CHE: { code: 'ch', name: 'Switzerland' },
  CHN: { code: 'cn', name: 'China' },
  CZE: { code: 'cz', name: 'Czech Republic' },
  DEU: { code: 'de', name: 'Germany' },
  DNK: { code: 'dk', name: 'Denmark' },
  ESP: { code: 'es', name: 'Spain' },
  FIN: { code: 'fi', name: 'Finland' },
  FRA: { code: 'fr', name: 'France' },
  GER: { code: 'de', name: 'Germany' },
  GBR: { code: 'gb', name: 'United Kingdom' },
  HKG: { code: 'hk', name: 'Hong Kong' },
  IND: { code: 'in', name: 'India' },
  IDN: { code: 'id', name: 'Indonesia' },
  IRL: { code: 'ie', name: 'Ireland' },
  ITA: { code: 'it', name: 'Italy' },
  JPN: { code: 'jp', name: 'Japan' },
  KOR: { code: 'kr', name: 'South Korea' },
  MEX: { code: 'mx', name: 'Mexico' },
  MYS: { code: 'my', name: 'Malaysia' },
  NED: { code: 'nl', name: 'Netherlands' },
  NLD: { code: 'nl', name: 'Netherlands' },
  NOR: { code: 'no', name: 'Norway' },
  NZL: { code: 'nz', name: 'New Zealand' },
  PHL: { code: 'ph', name: 'Philippines' },
  POL: { code: 'pl', name: 'Poland' },
  PRT: { code: 'pt', name: 'Portugal' },
  POR: { code: 'pt', name: 'Portugal' },
  RSA: { code: 'za', name: 'South Africa' },
  SGP: { code: 'sg', name: 'Singapore' },
  SUI: { code: 'ch', name: 'Switzerland' },
  SWE: { code: 'se', name: 'Sweden' },
  THA: { code: 'th', name: 'Thailand' },
  TPE: { code: 'tw', name: 'Taiwan' },
  TWN: { code: 'tw', name: 'Taiwan' },
  USA: { code: 'us', name: 'United States' },
  VNM: { code: 'vn', name: 'Vietnam' },
  ZAF: { code: 'za', name: 'South Africa' },
};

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
  // HYRESULT pages have two LD+JSON scripts: first is Organization, second is Person.
  // We need the one containing a Person in its @graph.
  const matches = html.match(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g);
  if (!matches || matches.length === 0) return null;

  for (const scriptTag of matches) {
    const innerMatch = scriptTag.match(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/);
    if (!innerMatch) continue;

    try {
      const parsed = JSON.parse(innerMatch[1]) as Record<string, unknown>;
      // Check if this LD+JSON contains a Person (athlete profile)
      const graph = parsed['@graph'] as Array<Record<string, unknown>> | undefined;
      if (Array.isArray(graph) && graph.some((item) => item['@type'] === 'Person')) {
        return parsed;
      }
      // Also accept if it has a top-level name (legacy format)
      if (typeof parsed.name === 'string' && parsed.name.length > 0) {
        return parsed;
      }
    } catch {
      continue;
    }
  }

  return null;
}

function extractPersonFromLdJson(ldJson: Record<string, unknown>): { name?: string; nationality?: string } {
  // Try top-level first (legacy format)
  if (typeof ldJson.name === 'string') {
    return {
      name: ldJson.name,
      nationality: typeof ldJson.nationality === 'string' ? ldJson.nationality : undefined,
    };
  }

  // Look for Person in @graph
  const graph = ldJson['@graph'] as Array<Record<string, unknown>> | undefined;
  if (Array.isArray(graph)) {
    const person = graph.find((item) => item['@type'] === 'Person');
    if (person && typeof person.name === 'string') {
      const nationality = person.nationality as Record<string, unknown> | undefined;
      return {
        name: person.name,
        nationality: typeof nationality?.name === 'string' ? nationality.name : undefined,
      };
    }
  }

  return {};
}

function extractSummary(html: string): string | undefined {
  // Try the plain HTML div pattern first
  const match = html.match(/<div class="text-xs md:text-sm lg:text-base text-muted-foreground">([^<]+)<\/div>/);
  if (match) {
    return decodeHtmlEntities(match[1]).replace(/\s+/g, ' ').trim();
  }

  // Fallback: extract from RSC content (Next.js streaming format)
  // The summary appears as a React element with children array of strings and numbers
  const rscContent = extractRSCContent(html);
  const summaryMatch = rscContent.match(/"className":"text-xs md:text-sm lg:text-base text-muted-foreground","children":\[([^\]]+)\]/);
  if (summaryMatch) {
    const childrenStr = summaryMatch[1];
    // Children are alternating strings and numbers: "HYROX PRO athlete",", ",8," race","s",...
    const parts: string[] = [];
    const tokenRegex = /"([^"]*)"|(-?\d+)/g;
    let tokenMatch;
    while ((tokenMatch = tokenRegex.exec(childrenStr)) !== null) {
      if (tokenMatch[1] !== undefined) {
        parts.push(tokenMatch[1]);
      } else if (tokenMatch[2] !== undefined) {
        parts.push(tokenMatch[2]);
      }
    }
    return parts.join('').replace(/\s+/g, ' ').trim() || undefined;
  }

  return undefined;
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

function normalizeFlagCode(value: string | undefined): string | undefined {
  const code = `${value ?? ''}`.trim().toLowerCase();
  if (!code) return undefined;
  if (code === 'twn' || code === 'tpe' || code === 'taiwan' || code === 'chinese taipei') return 'tw';
  return code;
}

function extractFlagInfo(html: string): { countryCode?: string; countryName?: string } {
  const codeMatch = html.match(/https:\/\/cdn\.hyresult\.com\/flags\/([^/?"']+)\.svg(?:\?[^"']*)?/i)
    ?? html.match(/\/flags\/([^/?"']+)\.svg(?:\?[^"']*)?/i)
    ?? html.match(/data-src="https:\/\/cdn\.hyresult\.com\/flags\/([^/?"']+)\.svg(?:\?[^"']*)?/i);

  const countryName = html.match(/\balt="([^"]+)"/i)?.[1]
    ?? html.match(/\btitle="([^"]+)"/i)?.[1];

  return {
    countryCode: normalizeFlagCode(codeMatch?.[1]),
    countryName,
  };
}

function flagInfoFromNation(nation: string | undefined): { countryCode?: string; countryName?: string } {
  const normalized = `${nation ?? ''}`.trim().toUpperCase();
  const mapped = NATION_TO_COUNTRY_CODE[normalized];
  if (!mapped) return {};

  return {
    countryCode: mapped.code,
    countryName: mapped.name,
  };
}

function normalizeNationality(value: string | undefined): string | undefined {
  const normalized = `${value ?? ''}`.trim();
  if (!normalized) return undefined;

  return NATION_TO_COUNTRY_CODE[normalized.toUpperCase()]?.name ?? normalized;
}

function extractSerializedNationInfoByResult(html: string): Map<string, { countryCode?: string; countryName?: string }> {
  const byResult = new Map<string, { countryCode?: string; countryName?: string }>();

  for (const match of html.matchAll(/\\?"idp\\?":\\?"([A-Za-z0-9]+)\\?"/g)) {
    const resultId = match[1];
    if (!resultId || match.index === undefined) continue;

    const snippet = html.slice(Math.max(0, match.index - 1600), match.index + 1600);
    const nations = Array.from(snippet.matchAll(/\\?"nation\\?":(?:null|\\?"([A-Z]{3})\\?")/g), (nationMatch) => nationMatch[1])
      .filter((nation): nation is string => typeof nation === 'string' && nation.length > 0);
    const flagInfo = flagInfoFromNation(nations[0]);
    if (!flagInfo.countryCode) continue;

    const existing = byResult.get(resultId);
    if (!existing?.countryCode) {
      byResult.set(resultId, flagInfo);
    }
  }

  return byResult;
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

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeSerializedHtml(value: string): string {
  return decodeHtmlEntities(
    value
      .replace(/\\u003c/g, '<')
      .replace(/\\u003e/g, '>')
      .replace(/\\u0026/g, '&')
      .replace(/\\"/g, '"')
      .replace(/\\\//g, '/')
      .replace(/\\n/g, ' ')
      .replace(/\\r/g, ' ')
      .replace(/\\t/g, ' '),
  );
}

function visibleText(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' '),
  ).trim();
}

function toHyresultUrl(value: string): string {
  const trimmed = value.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }

  return trimmed.startsWith('/')
    ? `${HYRESULT_BASE_URL}${trimmed}`
    : `${HYRESULT_BASE_URL}/${trimmed}`;
}

function validateHyresultUrl(value: string, allowedPrefixes: string[]): string {
  const normalized = toHyresultUrl(value);
  const parsed = new URL(normalized);

  if (parsed.origin !== HYRESULT_BASE_URL || !allowedPrefixes.some((prefix) => parsed.pathname.startsWith(prefix))) {
    throw new Error('Invalid HYRESULT URL');
  }

  return parsed.toString();
}

function applyRaceTablePage(url: string, page: number): string {
  const parsed = new URL(url);
  if (page > 1) {
    parsed.searchParams.set('p', String(page));
  } else {
    parsed.searchParams.delete('p');
  }

  return parsed.toString();
}

function extractFirstImageUrl(snippet: string): string | undefined {
  const direct = snippet.match(/https:\/\/cdn\.hyresult\.com\/loc\/[^"',)\\]+\.jpg/i)?.[0];
  if (direct) return direct;

  const encoded = snippet.match(/url=(https%3A%2F%2Fcdn\.hyresult\.com%2Floc%2F[^&"']+?\.jpg)/i)?.[1];
  if (!encoded) return undefined;

  try {
    return decodeURIComponent(encoded);
  } catch {
    return undefined;
  }
}

function extractLocationParts(locationText?: string): Pick<EventSummary, 'country' | 'region' | 'location'> {
  const parts = `${locationText ?? ''}`
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length === 0) return {};

  const region = parts.length >= 2 ? parts[parts.length - 1] : undefined;
  const country = parts.length >= 2 ? parts[parts.length - 2] : parts[0];
  const location = parts.length >= 3 ? parts.slice(0, -2).join(', ') : undefined;
  return { country, region, location };
}

function fallbackEventName(slug: string): string {
  return slug
    .split('-')
    .filter((part) => !/^s\d+$/i.test(part))
    .map((part) => part.slice(0, 1).toUpperCase() + part.slice(1))
    .join(' ');
}

function parseEventCardFromSnippet(slug: string, snippet: string): EventSummary {
  const normalized = normalizeSerializedHtml(snippet);
  const name = stripHtml(normalized.match(/<h2[^>]*>([^<]+)<\/h2>/i)?.[1] ?? '')
    || normalized.match(/"children":"(HYROX[^"]+?)"/)?.[1]
    || fallbackEventName(slug);
  const afterName = normalized.slice(Math.max(0, normalized.indexOf(name)));
  const dateLabel = stripHtml(afterName.match(/class="text-sm font-semibold"[^>]*>([^<]+)<\/div>/i)?.[1] ?? '')
    || afterName.match(/"className":"text-sm font-semibold","children":"([^"]+)"/)?.[1]
    || stripHtml(afterName.match(/class="text-sm(?![^"]*text-muted)[^"]*"[^>]*>([^<]+)<\/div>/i)?.[1] ?? '')
    || afterName.match(/"className":"text-sm(?![^"]*text-muted)[^"]*","children":"([^"]+)"/)?.[1]
    || '';
  const locationText = stripHtml(afterName.match(/class="text-sm text-muted-foreground"[^>]*>([^<]+)<\/div>/i)?.[1] ?? '')
    || afterName.match(/"className":"text-sm text-muted-foreground","children":"([^"]+)"/)?.[1];
  const status = normalized.includes('>LIVE<') || normalized.includes('"children":"LIVE"')
    ? 'LIVE'
    : stripHtml(afterName.match(/>(in \d+ days)<\/span>/i)?.[1] ?? '')
      || afterName.match(/"children":"(in \d+ days)"/i)?.[1];
  const flagCode = normalized.match(/\/flags\/([a-z]{2})\.svg/i)?.[1]?.toLowerCase();

  return {
    slug,
    name,
    url: `${HYRESULT_BASE_URL}/event/${slug}`,
    dateLabel,
    ...extractLocationParts(locationText),
    imageUrl: extractFirstImageUrl(normalized),
    flagCode,
    status,
    isLive: status === 'LIVE',
  };
}

function scoreEventSummary(event: EventSummary): number {
  return (event.dateLabel ? 6 : 0)
    + (event.country ? 5 : 0)
    + (event.region ? 4 : 0)
    + (event.imageUrl ? 2 : 0)
    + (event.name.startsWith('HYROX') ? 1 : 0);
}

function expandReferencedSegments(source: string, snippet: string): string {
  const references = Array.from(snippet.matchAll(/\$L([0-9a-z]+)/gi), (match) => match[1]);
  let expanded = snippet;

  for (const reference of references) {
    const marker = `${reference}:[`;
    const markerIndex = source.indexOf(marker);
    if (markerIndex === -1) continue;
    expanded += ` ${source.slice(markerIndex, markerIndex + 3600)}`;
  }

  return expanded;
}

function extractEventSummaries(html: string): EventSummary[] {
  const slugMatches = Array.from(html.matchAll(/href="\/event\/([a-z0-9-]+)"/gi), (match) => match[1]);
  const slugs = Array.from(new Set(slugMatches));
  const events: EventSummary[] = [];
  const sources = [html, extractRSCContent(html)].filter((source) => source.length > 0);

  for (const slug of slugs) {
    const markers = [`href="/event/${slug}"`, `"href":"/event/${slug}"`];
    let bestEvent: EventSummary | null = null;

    for (const source of sources) {
      for (const marker of markers) {
        for (const match of source.matchAll(new RegExp(escapeRegExp(marker), 'g'))) {
          const markerIndex = match.index ?? -1;
          if (markerIndex < 0) continue;

          const snippet = source.slice(markerIndex, markerIndex + 6200);
          const event = parseEventCardFromSnippet(slug, expandReferencedSegments(source, snippet));
          if (!bestEvent || scoreEventSummary(event) > scoreEventSummary(bestEvent)) {
            bestEvent = event;
          }
        }
      }
    }

    events.push(bestEvent ?? parseEventCardFromSnippet(slug, html));
  }

  return events;
}

function eventDateLabelFromLdJson(ldJson: Record<string, unknown> | null): string {
  const startDate = typeof ldJson?.startDate === 'string' ? ldJson.startDate : undefined;
  const endDate = typeof ldJson?.endDate === 'string' ? ldJson.endDate : undefined;
  if (!startDate) return '';

  const start = new Date(startDate);
  const end = endDate ? new Date(endDate) : null;
  if (Number.isNaN(start.getTime())) return startDate;

  if (!end || Number.isNaN(end.getTime()) || startDate === endDate) {
    return start.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  if (start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth()) {
    return `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}–${end.getDate()}, ${end.getFullYear()}`;
  }

  return `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
}

function formatEventDivisionLabel(key: string): string {
  const words = key
    .split('-')
    .filter(Boolean)
    .map((word) => {
      if (word === 'pro') return 'PRO';
      if (word === 'men') return 'MEN';
      if (word === 'women') return 'WOMEN';
      if (word === 'mixed') return 'MIXED';
      return `${word.slice(0, 1).toUpperCase()}${word.slice(1)}`;
    });

  return `HYROX ${words.join(' ')}`.replace(/\s+/g, ' ').trim();
}

function extractCountNearPath(html: string, path: string, label: 'starters' | 'results'): number | undefined {
  const normalized = normalizeSerializedHtml(html);
  const index = normalized.indexOf(`href="${path}"`);
  if (index === -1) return undefined;

  const snippet = normalized.slice(index, index + 1800);
  const match = snippet.match(new RegExp(`(\\d+)\\s+${label}`, 'i'));
  return match ? Number.parseInt(match[1], 10) : undefined;
}

function extractEventDivisions(html: string, slug: string): EventDivision[] {
  const escapedSlug = escapeRegExp(slug);
  const divisions = new Map<string, EventDivision>();

  for (const match of html.matchAll(new RegExp(`href="(/starters/${escapedSlug}\\?dg=([a-z0-9-]+))"`, 'gi'))) {
    const path = decodeHtmlEntities(match[1]);
    const key = match[2].toLowerCase();
    const existing = divisions.get(key) ?? { key, label: formatEventDivisionLabel(key) };
    existing.starterUrl = `${HYRESULT_BASE_URL}${path}`;
    existing.starterCount = extractCountNearPath(html, path, 'starters');
    divisions.set(key, existing);
  }

  for (const match of html.matchAll(new RegExp(`href="(/ranking/${escapedSlug}-hyrox-([a-z0-9-]+))"`, 'gi'))) {
    const path = decodeHtmlEntities(match[1]);
    const key = match[2].toLowerCase();
    const existing = divisions.get(key) ?? { key, label: formatEventDivisionLabel(key) };
    existing.rankingUrl = `${HYRESULT_BASE_URL}${path}`;
    existing.resultCount = extractCountNearPath(html, path, 'results');
    divisions.set(key, existing);
  }

  return Array.from(divisions.values()).sort((left, right) => left.label.localeCompare(right.label));
}

function extractExternalHrefByLabel(html: string, label: string): string | undefined {
  const normalized = normalizeSerializedHtml(html);
  const match = normalized.match(new RegExp(`href="([^"]+)"[^>]*>[\\s\\S]{0,300}${escapeRegExp(label)}`, 'i'));
  if (!match) return undefined;
  return decodeHtmlEntities(match[1]);
}

function extractEventMessage(html: string): string | undefined {
  const text = visibleText(html);
  const match = text.match(/Divisions and qualification slots[^.]+\.[^.]+\./i);
  return match?.[0];
}

async function fetchEvents(year: number, month: number): Promise<EventSummary[]> {
  const paddedMonth = month.toString().padStart(2, '0');
  const html = await fetchHtml(`${HYRESULT_BASE_URL}/events/${year}/${paddedMonth}`);
  return extractEventSummaries(html);
}

async function fetchEventDetail(slug: string): Promise<EventDetail> {
  const url = `${HYRESULT_BASE_URL}/event/${slug}`;
  const html = await fetchHtml(url);
  const ldJson = extractLdJson(html);
  const normalized = normalizeSerializedHtml(html);
  const title = stripHtml(normalized.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '')
    || (typeof ldJson?.name === 'string' ? ldJson.name : fallbackEventName(slug));
  const imageUrl = typeof ldJson?.image === 'string' ? ldJson.image : extractFirstImageUrl(normalized);
  const ldLocation = ldJson?.location;
  const address = isObjectRecord(ldLocation) && typeof ldLocation.address === 'string'
    ? ldLocation.address
    : stripHtml(normalized.match(/class="text-xs md:text-sm text-gray-300"[^>]*>([^<]+)<\/div>/i)?.[1] ?? '');

  return {
    slug,
    name: title,
    url,
    dateLabel: stripHtml(normalized.match(/class="flex flex-row gap-2 items-center font-bold[^"]*"[^>]*>([^<]+)</i)?.[1] ?? '')
      || eventDateLabelFromLdJson(ldJson),
    imageUrl,
    address,
    registerUrl: extractExternalHrefByLabel(html, 'Register'),
    startWavesUrl: `${HYRESULT_BASE_URL}/starters/${slug}`,
    directionsUrl: extractExternalHrefByLabel(html, 'Directions'),
    divisions: extractEventDivisions(html, slug),
    message: extractEventMessage(html),
  };
}

function extractAgeGroup(value?: string): string | undefined {
  return `${value ?? ''}`.match(/\b(?:\d{2}-\d{2}|\d{2}\+)\b/)?.[0];
}

function parseAthleteMatches(cell: string): Array<{ path: string; name: string }> {
  return Array.from(
    cell.matchAll(/href="(\/athlete\/[^"#?]+)"[^>]*>([^<]+)<\/a>/gi),
    (match) => ({
      path: match[1],
      name: stripHtml(match[2]),
    }),
  ).filter((match) => match.name.length > 0);
}

function parseStarterEntries(html: string): RaceTableEntry[] {
  const rows = Array.from(html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi), (match) => match[1]);
  const entries: RaceTableEntry[] = [];
  const seen = new Set<string>();

  for (const row of rows) {
    if (!row.includes('/athlete/')) continue;

    const cells = Array.from(row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi), (match) => match[1]);
    const athleteCellIndex = cells.findIndex((cell) => cell.includes('/athlete/'));
    if (athleteCellIndex === -1) continue;

    const athleteMatches = parseAthleteMatches(cells[athleteCellIndex]);
    if (athleteMatches.length === 0) continue;

    const athleteName = athleteMatches.map((match) => match.name).join(', ');
    const athletes = athleteMatches.map((match) => ({
      name: match.name,
      url: `${HYRESULT_BASE_URL}${match.path}`,
    }));
    const athleteUrl = `${HYRESULT_BASE_URL}${athleteMatches[0].path}`;
    const flagInfo = extractFlagInfo(cells[athleteCellIndex]);
    const divisionCell = stripHtml(cells[athleteCellIndex + 1] ?? '');
    const ageGroup = extractAgeGroup(stripHtml(cells[athleteCellIndex + 2] ?? '')) ?? extractAgeGroup(divisionCell);
    const division = ageGroup ? divisionCell.replace(ageGroup, '').trim() : divisionCell;
    const wave = stripHtml(cells[0] ?? '');
    const key = `${wave}-${athleteUrl}-${division}-${ageGroup ?? ''}`;
    if (seen.has(key)) continue;
    seen.add(key);

    entries.push({
      athleteName,
      athleteUrl,
      athletes,
      countryCode: flagInfo.countryCode,
      countryName: flagInfo.countryName,
      division,
      ageGroup,
      wave,
    });
  }

  return entries;
}

function countRaceResultRows(html: string): number {
  return Array.from(html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi), (match) => match[1])
    .filter((row) => row.includes('/result/'))
    .length;
}

function parseResultEntries(html: string): RaceTableEntry[] {
  const rows = Array.from(html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi), (match) => match[1]);
  const entries: RaceTableEntry[] = [];
  const seen = new Set<string>();
  const serializedResultTimes = extractSerializedResultTimes(html);
  const serializedNationInfo = extractSerializedNationInfoByResult(html);

  for (const row of rows) {
    if (!row.includes('/athlete/') || !row.includes('/result/')) continue;

    const cells = Array.from(row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi), (match) => match[1]);
    const athleteCellIndex = cells.findIndex((cell) => cell.includes('/athlete/'));
    if (athleteCellIndex === -1) continue;

    const athleteMatches = parseAthleteMatches(cells[athleteCellIndex]);
    if (athleteMatches.length === 0) continue;

    const numericRanks = cells
      .slice(0, athleteCellIndex)
      .map((cell) => stripHtml(cell))
      .filter((text) => /^\d+$/.test(text))
      .map((text) => Number.parseInt(text, 10));
    const resultMatch = row.match(/href="(\/result\/[^"#?]+)"/i);
    const resultId = resultMatch?.[1]?.split('/').pop();
    const timeCell = cells.slice(athleteCellIndex + 1).find((cell) => /\b\d{1,2}:\d{2}(?::\d{2})?\b/.test(stripHtml(cell)));
    const timeText = (timeCell ? stripHtml(timeCell).match(/\b\d{1,2}:\d{2}(?::\d{2})?\b/)?.[0] : undefined)
      ?? (resultId ? serializedResultTimes.get(resultId) : undefined);
    const athleteName = athleteMatches.map((match) => match.name).join(', ');
    const athletes = athleteMatches.map((match) => ({
      name: match.name,
      url: `${HYRESULT_BASE_URL}${match.path}`,
    }));
    const athleteUrl = `${HYRESULT_BASE_URL}${athleteMatches[0].path}`;
    const flagInfo = extractFlagInfo(cells[athleteCellIndex]);
    const fallbackFlagInfo = resultId ? serializedNationInfo.get(resultId) : undefined;
    const key = resultMatch?.[1] ?? `${numericRanks.join('-')}-${athleteUrl}`;
    if (seen.has(key)) continue;
    seen.add(key);

    entries.push({
      rank: numericRanks[0],
      rankAgeGroup: numericRanks[1],
      athleteName,
      athleteUrl,
      athletes,
      countryCode: flagInfo.countryCode ?? fallbackFlagInfo?.countryCode,
      countryName: flagInfo.countryName ?? fallbackFlagInfo?.countryName,
      ageGroup: extractAgeGroup(stripHtml(cells[athleteCellIndex + 1] ?? '')),
      formattedTime: timeText,
      timeSeconds: parseDurationToSeconds(timeText),
      resultUrl: resultMatch ? `${HYRESULT_BASE_URL}${resultMatch[1]}` : undefined,
    });
  }

  if (entries.length > 0) return entries;

  return parseRankingEntries(html).map((entry) => ({
    rank: entry.rank,
    athleteName: entry.athleteName,
    athleteUrl: entry.athleteUrl,
    countryCode: entry.countryCode,
    countryName: entry.countryName,
    formattedTime: entry.formattedTime,
    timeSeconds: entry.timeSeconds,
    resultUrl: entry.resultUrl,
  }));
}

function getDivisionKeyFromTableUrl(url: string): string {
  const parsed = new URL(toHyresultUrl(url));
  const starterDivision = parsed.searchParams.get('dg');
  if (starterDivision) return starterDivision;

  const rankingMatch = parsed.pathname.match(/\/ranking\/.+?-hyrox-([a-z0-9-]+)$/i);
  return rankingMatch?.[1] ?? '';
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

function findPersonalBestForDivision(personalBests: PersonalBest[], divisionKey: string): PersonalBest | undefined {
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

function findPbForDivision(profile: AthleteProfile, divisionKey: string): PersonalBest | undefined {
  return findPersonalBestForDivision(profile.personalBests, divisionKey);
}

async function fetchAthleteDivisionPb(url: string, divisionKey: string): Promise<PersonalBest | undefined> {
  const html = await fetchHtml(url);
  const races = parseAthleteDataArray<unknown>(html, 'races').filter(isRaceRecord);
  return findPersonalBestForDivision(derivePersonalBests(races), divisionKey);
}

async function enrichEntriesWithPb(entries: RaceTableEntry[], divisionKey: string): Promise<RaceTableEntry[]> {
  if (!divisionKey || entries.length === 0) return entries;

  const enrichedEntries = entries.slice();
  const pbByAthleteUrl = new Map<string, Promise<PersonalBest | undefined>>();

  const getPb = (url: string) => {
    const existing = pbByAthleteUrl.get(url);
    if (existing) return existing;

    const request = fetchAthleteDivisionPb(url, divisionKey);
    pbByAthleteUrl.set(url, request);
    return request;
  };

  await Promise.all(
    enrichedEntries.slice(0, PB_ENRICH_LIMIT).map(async (entry, index) => {
      try {
        const entryAthletes = entry.athletes?.length
          ? entry.athletes
          : [{ name: entry.athleteName, url: entry.athleteUrl }];
        const athletes = await Promise.all(entryAthletes.map(async (athlete) => {
          try {
            const pb = await getPb(athlete.url);
            if (!pb) return athlete;

            return {
              ...athlete,
              formattedPb: pb.formattedTime,
              pbSeconds: pb.timeSeconds,
            };
          } catch {
            return athlete;
          }
        }));
        const entryPb = athletes.find((athlete) => athlete.url === entry.athleteUrl && typeof athlete.pbSeconds === 'number')
          ?? athletes.find((athlete) => typeof athlete.pbSeconds === 'number');

        enrichedEntries[index] = {
          ...entry,
          athletes,
          formattedPb: entryPb?.formattedPb,
          pbSeconds: entryPb?.pbSeconds,
        };
      } catch {
        // Keep the table usable when one athlete profile cannot be enriched.
      }
    }),
  );

  return enrichedEntries;
}

function sortRaceEntries(entries: RaceTableEntry[], kind: RaceTableKind, sortMode: RaceSortMode): RaceTableEntry[] {
  const sorted = entries.slice();
  const hasPb = sorted.some((entry) => typeof entry.pbSeconds === 'number');

  if (sortMode === 'pb' && hasPb) {
    return sorted.sort((left, right) => {
      const pbDelta = (left.pbSeconds ?? Number.MAX_SAFE_INTEGER) - (right.pbSeconds ?? Number.MAX_SAFE_INTEGER);
      if (pbDelta !== 0) return pbDelta;
      return left.athleteName.localeCompare(right.athleteName);
    });
  }

  if (kind === 'results') {
    return sorted.sort((left, right) => {
      const rankDelta = (left.rank ?? Number.MAX_SAFE_INTEGER) - (right.rank ?? Number.MAX_SAFE_INTEGER);
      if (rankDelta !== 0) return rankDelta;
      return (left.timeSeconds ?? Number.MAX_SAFE_INTEGER) - (right.timeSeconds ?? Number.MAX_SAFE_INTEGER);
    });
  }

  return sorted.sort((left, right) => {
    const waveDelta = `${left.wave ?? ''}`.localeCompare(`${right.wave ?? ''}`);
    if (waveDelta !== 0) return waveDelta;
    return left.athleteName.localeCompare(right.athleteName);
  });
}

async function fetchRaceTable(tableUrl: string, tableKind: RaceTableKind, sortMode: RaceSortMode, page = 1): Promise<RaceTable> {
  const validatedUrl = validateHyresultUrl(tableUrl, tableKind === 'starters' ? ['/starters/'] : ['/ranking/']);
  const pageUrl = applyRaceTablePage(validatedUrl, page);
  const html = await fetchHtml(pageUrl);
  const divisionKey = getDivisionKeyFromTableUrl(pageUrl);
  const parsedEntries = tableKind === 'starters' ? parseStarterEntries(html) : parseResultEntries(html);
  const entriesWithPb = sortMode === 'pb' ? await enrichEntriesWithPb(parsedEntries, divisionKey) : parsedEntries;
  const entries = sortRaceEntries(entriesWithPb, tableKind, sortMode);
  const heading = stripHtml(normalizeSerializedHtml(html).match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '');
  const rawResultRows = tableKind === 'results' ? countRaceResultRows(html) : entries.length;
  const hasMore = rawResultRows >= 100 && entries.length > 0;

  return {
    kind: tableKind,
    url: pageUrl,
    label: heading || undefined,
    entries,
    updatedAt: new Date().toISOString(),
    sortMode,
    page,
    hasMore,
    nextPage: hasMore ? page + 1 : undefined,
    sourceHasPb: entries.some((entry) => typeof entry.pbSeconds === 'number' || entry.athletes?.some((athlete) => typeof athlete.pbSeconds === 'number')),
  };
}

function findJsonArrayStart(source: string, marker: string): number {
  let searchIndex = 0;

  while (searchIndex < source.length) {
    const markerIndex = source.indexOf(marker, searchIndex);
    if (markerIndex === -1) return -1;

    let valueIndex = markerIndex + marker.length;
    while (/\s/.test(source[valueIndex] ?? '')) {
      valueIndex += 1;
    }

    if (source[valueIndex] === '[') {
      return valueIndex;
    }

    searchIndex = markerIndex + marker.length;
  }

  return -1;
}

function extractEscapedJsonArray(html: string, marker: string): string | null {
  const startIndex = findJsonArrayStart(html, marker);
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

function extractJsonArray(source: string, startIndex: number): string | null {
  if (source[startIndex] !== '[') return null;

  let depth = 0;
  let inString = false;
  let escaping = false;

  for (let index = startIndex; index < source.length; index += 1) {
    const character = source[index];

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
        return source.slice(startIndex, index + 1);
      }
    }
  }

  return null;
}

function parseJsonArray<T>(source: string, marker: string): T[] {
  const startIndex = findJsonArrayStart(source, marker);
  if (startIndex === -1) return [];

  const jsonArray = extractJsonArray(source, startIndex);
  if (!jsonArray) return [];

  try {
    const parsed = JSON.parse(jsonArray);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function parseJsonArrays<T>(source: string, marker: string): T[][] {
  const arrays: T[][] = [];
  let searchIndex = 0;

  while (searchIndex < source.length) {
    const markerIndex = source.indexOf(marker, searchIndex);
    if (markerIndex === -1) break;

    const startIndex = findJsonArrayStart(source.slice(markerIndex), marker);
    if (startIndex === -1) {
      searchIndex = markerIndex + marker.length;
      continue;
    }

    const absoluteStartIndex = markerIndex + startIndex;
    const jsonArray = extractJsonArray(source, absoluteStartIndex);
    if (!jsonArray) {
      searchIndex = markerIndex + marker.length;
      continue;
    }

    try {
      const parsed = JSON.parse(jsonArray);
      if (Array.isArray(parsed)) {
        arrays.push(parsed as T[]);
      }
    } catch {
      // Continue scanning; HYRESULT pages can contain several similarly named RSC arrays.
    }

    searchIndex = absoluteStartIndex + jsonArray.length;
  }

  return arrays;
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

function parseAthleteDataArray<T>(html: string, key: string): T[] {
  const rscContent = extractRSCContent(html);
  const fromRsc = parseJsonArray<T>(rscContent, `"${key}":`);
  if (fromRsc.length > 0) return fromRsc;

  return parseEmbeddedArray<T>(html, `\\"${key}\\":`);
}

function parseAthleteDataArrayMatching<T>(
  html: string,
  key: string,
  predicate: (value: unknown) => value is T,
): T[] {
  const rscContent = extractRSCContent(html);
  const rscArrays = parseJsonArrays<unknown>(rscContent, `"${key}":`);
  const matchingRscArray = rscArrays
    .map((array) => array.filter(predicate))
    .find((array) => array.length > 0);

  if (matchingRscArray) return matchingRscArray;

  return parseAthleteDataArray<unknown>(html, key).filter(predicate);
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
    nationality: normalizeNationality(profile.nationality),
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
  const person = ldJson ? extractPersonFromLdJson(ldJson) : {};
  const summary = extractSummary(html);
  const slug = url.split('/').filter(Boolean).at(-1) ?? '';
  const races = parseAthleteDataArrayMatching(html, 'races', isRaceRecord);
  const partners = parseAthleteDataArrayMatching(html, 'partners', isPartnerRecord);
  const counts = parseCountsFromSummary(summary);

  if (!person.name || races.length === 0) {
    throw new Error('Could not parse athlete page');
  }

  return {
    name: person.name,
    slug,
    url,
    nationality: normalizeNationality(person.nationality),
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

function extractCandidateUrlsFromHyresultSearch(html: string): string[] {
  // HYRESULT search page embeds athlete URLs in escaped JSON strings like \"\/athlete\/slug\"
  // and in RSC payloads. Extract unique /athlete/ slugs.
  const matches = Array.from(
    html.matchAll(/\\?\/athlete\\?\/([a-z0-9-]+)/g),
    (match) => `${HYRESULT_BASE_URL}/athlete/${match[1]}`,
  );

  return Array.from(new Set(matches));
}

async function searchCandidateUrls(name: string): Promise<string[]> {
  // Use HYRESULT's own search page to discover athlete URLs.
  // The search page at /search?q=... returns athlete links in the HTML/RSC stream.
  const searchUrl = `${HYRESULT_SEARCH_URL}?q=${encodeURIComponent(name)}`;

  try {
    const searchHtml = await fetchHtml(searchUrl);
    const urls = extractCandidateUrlsFromHyresultSearch(searchHtml);
    return urls.slice(0, 10);
  } catch {
    // Fall through — direct slug guessing will be attempted in searchCandidates.
  }

  return [];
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
    let raceMode = url.searchParams.get('raceMode')?.trim();
    let year = url.searchParams.get('year')?.trim();
    let month = url.searchParams.get('month')?.trim();
    let eventSlug = url.searchParams.get('eventSlug')?.trim();
    let tableKind = url.searchParams.get('tableKind')?.trim();
    let tableUrl = url.searchParams.get('tableUrl')?.trim();
    let sortMode = url.searchParams.get('sortMode')?.trim();
    let page = url.searchParams.get('page')?.trim();

    if (req.method === 'POST') {
      const body = await req.json().catch(() => ({})) as {
        name?: string;
        url?: string;
        idp?: string;
        rankingMode?: string;
        rankingSlug?: string;
        raceMode?: string;
        year?: number | string;
        month?: number | string;
        eventSlug?: string;
        tableKind?: string;
        tableUrl?: string;
        sortMode?: string;
        page?: number | string;
      };
      name = body.name?.trim() ?? name;
      athleteUrl = body.url?.trim() ?? athleteUrl;
      idp = body.idp?.trim() ?? idp;
      rankingMode = body.rankingMode?.trim() ?? rankingMode;
      rankingSlug = body.rankingSlug?.trim() ?? rankingSlug;
      raceMode = body.raceMode?.trim() ?? raceMode;
      year = body.year !== undefined ? String(body.year).trim() : year;
      month = body.month !== undefined ? String(body.month).trim() : month;
      eventSlug = body.eventSlug?.trim() ?? eventSlug;
      tableKind = body.tableKind?.trim() ?? tableKind;
      tableUrl = body.tableUrl?.trim() ?? tableUrl;
      sortMode = body.sortMode?.trim() ?? sortMode;
      page = body.page !== undefined ? String(body.page).trim() : page;
    }

    if (raceMode) {
      if (raceMode === 'events') {
        const parsedYear = Number.parseInt(`${year ?? ''}`, 10);
        const parsedMonth = Number.parseInt(`${month ?? ''}`, 10);
        if (!Number.isFinite(parsedYear) || parsedYear < 2020 || parsedYear > 2035 || !Number.isFinite(parsedMonth) || parsedMonth < 1 || parsedMonth > 12) {
          return json({ error: 'Invalid event month' }, 400);
        }

        const events = await fetchEvents(parsedYear, parsedMonth);
        return json({ events });
      }

      if (raceMode === 'eventDetail') {
        if (!eventSlug || !/^[a-z0-9-]+$/.test(eventSlug)) {
          return json({ error: 'Invalid event slug' }, 400);
        }

        const event = await fetchEventDetail(eventSlug);
        return json({ event });
      }

      if (raceMode === 'table') {
        if (tableKind !== 'starters' && tableKind !== 'results') {
          return json({ error: 'Invalid race table kind' }, 400);
        }

        if (!tableUrl) {
          return json({ error: 'Missing race table URL' }, 400);
        }

        const normalizedSortMode: RaceSortMode = sortMode === 'pb' ? 'pb' : 'actual';
        const parsedPage = Number.parseInt(`${page ?? '1'}`, 10);
        if (!Number.isFinite(parsedPage) || parsedPage < 1 || parsedPage > 200) {
          return json({ error: 'Invalid race table page' }, 400);
        }

        const table = await fetchRaceTable(tableUrl, tableKind, normalizedSortMode, parsedPage);
        return json({ table });
      }

      return json({ error: 'Invalid race mode' }, 400);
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
