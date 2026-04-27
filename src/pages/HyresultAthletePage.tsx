import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  ChevronLeft,
  CloudOff,
  Clock3,
  ExternalLink,
  Link2,
  Loader2,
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
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { HyresultAthleteCandidate, HyresultAthleteProfile, HyresultRaceResult, UserProfile } from '@/types';
import { fetchHyresultAthleteProfile, fetchHyresultRaceResultStats, HyresultMetricStat, HyresultRaceResultStats, searchHyresultAthletes } from '@/lib/hyresult';
import { loadStoredProfile, saveStoredProfile } from '@/lib/profileStorage';

type StatsSubpage = 'races' | 'personal-bests' | 'timings';

const splitOrder: Array<{ key: keyof HyresultRaceResult; label: string }> = [
  { key: 't_r1', label: 'Run 1' },
  { key: 't_w1', label: 'Ski Erg' },
  { key: 't_r2', label: 'Run 2' },
  { key: 't_w2', label: 'Sled Push' },
  { key: 't_r3', label: 'Run 3' },
  { key: 't_w3', label: 'Sled Pull' },
  { key: 't_r4', label: 'Run 4' },
  { key: 't_w4', label: 'Burpee Broad Jump' },
  { key: 't_r5', label: 'Run 5' },
  { key: 't_w5', label: 'Row' },
  { key: 't_r6', label: 'Run 6' },
  { key: 't_w6', label: 'Farmers Carry' },
  { key: 't_r7', label: 'Run 7' },
  { key: 't_w7', label: 'Sandbag Lunges' },
  { key: 't_r8', label: 'Run 8' },
  { key: 't_w8', label: 'Wall Balls' },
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

function buildRaceSubtitle(profile: HyresultAthleteCandidate): string {
  const parts = [
    `${profile.races} race${profile.races === 1 ? '' : 's'}`,
    `${profile.divisions} division${profile.divisions === 1 ? '' : 's'}`,
    `${profile.seasons} season${profile.seasons === 1 ? '' : 's'}`,
  ];

  if (profile.partners > 0) {
    parts.push(`${profile.partners} partner${profile.partners === 1 ? '' : 's'}`);
  }

  return parts.join(' • ');
}

function formatDate(value?: string | null): string {
  if (!value) return 'Unknown date';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function categoryLabel(race: HyresultRaceResult): string {
  return race.gender || 'Unknown category';
}

function buildRaceCategoryLine(race: HyresultRaceResult): string {
  const division = `${race.division ?? ''}`.trim();
  const gender = `${race.gender ?? ''}`.trim();
  const agegroup = `${race.agegroup ?? ''}`.trim();

  const segments: string[] = [];

  if (division && division.toUpperCase() !== 'HYROX') {
    segments.push(division.replace(/^HYROX\s+/i, '').trim());
  }

  if (gender) {
    segments.push(gender);
  }

  if (agegroup) {
    segments.push(agegroup);
  }

  return segments.join(' ') || 'Category unavailable';
}

function buildRacePartnerLine(race: HyresultRaceResult, knownPartners?: string[]): string | null {
  if (`${race.division ?? ''}`.toUpperCase() === 'HYROX') {
    return null;
  }

  if (!knownPartners?.length) {
    return null;
  }

  return `+ ${knownPartners.join(', ')}`;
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
  label: string;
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
  singleOpen: 'Single Open',
  singlePro: 'Single Pro',
  doubleOpen: 'Double Open',
  doublePro: 'Double Pro',
  doubleMixed: 'Double Mixed',
  relayMen: 'Relay Men',
  relayWomen: 'Relay Women',
  relayMixed: 'Relay Mixed',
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
        label: categoryLabels[key],
        value: best,
        count: values.filter((value) => value === best).length,
      };
    })
    .sort((left, right) => left.value - right.value || left.label.localeCompare(right.label));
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

const stationDefs: Array<{ key: keyof HyresultRaceResult; label: string }> = [
  { key: 't_w1', label: 'SkiErg' },
  { key: 't_w2', label: 'Sled Push' },
  { key: 't_w3', label: 'Sled Pull' },
  { key: 't_w4', label: 'Burpee BJ' },
  { key: 't_w5', label: 'Row' },
  { key: 't_w6', label: 'Farmers C.' },
  { key: 't_w7', label: 'S. Lunges' },
  { key: 't_w8', label: 'Wall Balls' },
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
    points.push({ label: 'Running', score: scoreVsPB(raceRunTotal, pbRunTotal) });
  }

  for (const def of stationDefs) {
    const raceTime = readRaceMetric(race, def.key);
    const stat = splitStats.find((s) => s.key === String(def.key));
    if (raceTime && stat?.fastest) {
      points.push({ label: def.key === 't_w7' ? 'F.Lunges' : def.label, score: scoreVsPB(raceTime, stat.fastest) });
    }
  }

  return points;
}

function importProfileStats(baseProfile: UserProfile, hyresultProfile: HyresultAthleteProfile, name: string): UserProfile {
  const nextProfile: UserProfile = {
    ...baseProfile,
    name: name.trim() || baseProfile.name,
    hyresultProfile,
    hyroxOpenPB: hyresultProfile.bestOpenPbSeconds ?? baseProfile.hyroxOpenPB,
    hyroxProPB: hyresultProfile.bestProPbSeconds ?? baseProfile.hyroxProPB,
    stationTimes: {
      ...baseProfile.stationTimes,
      skiErg: hyresultProfile.averageSoloStationSplits?.t_w1 ?? baseProfile.stationTimes?.skiErg,
      sledPush: hyresultProfile.averageSoloStationSplits?.t_w2 ?? baseProfile.stationTimes?.sledPush,
      sledPull: hyresultProfile.averageSoloStationSplits?.t_w3 ?? baseProfile.stationTimes?.sledPull,
      burpeeBroadJump: hyresultProfile.averageSoloStationSplits?.t_w4 ?? baseProfile.stationTimes?.burpeeBroadJump,
      rowing: hyresultProfile.averageSoloStationSplits?.t_w5 ?? baseProfile.stationTimes?.rowing,
      farmersCarry: hyresultProfile.averageSoloStationSplits?.t_w6 ?? baseProfile.stationTimes?.farmersCarry,
      lunges: hyresultProfile.averageSoloStationSplits?.t_w7 ?? baseProfile.stationTimes?.lunges,
      wallBalls: hyresultProfile.averageSoloStationSplits?.t_w8 ?? baseProfile.stationTimes?.wallBalls,
    },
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

const HyresultAthletePage = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [name, setName] = useState('');
  const [candidates, setCandidates] = useState<HyresultAthleteCandidate[]>([]);
  const [activeTab, setActiveTab] = useState<StatsSubpage>('races');
  const [selectedRace, setSelectedRace] = useState<HyresultRaceResult | null>(null);
  const [searching, setSearching] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(() => !navigator.onLine);
  const [resultStats, setResultStats] = useState<HyresultRaceResultStats | null>(null);
  const [loadingResultStats, setLoadingResultStats] = useState(false);

  const selectedProfile = useMemo(() => normalizeHyresultProfile(profile?.hyresultProfile), [profile?.hyresultProfile]);

  useEffect(() => {
    const storedProfile = loadStoredProfile();
    setProfile(storedProfile);
    setName(storedProfile?.name ?? '');
  }, []);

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

  const timingRows = useMemo(() => {
    const splitStats = selectedProfile?.splitStats ?? [];

    return splitOrder.map(({ key, label }, index) => {
      const stat = splitStats.find((item) => item.key === key);

      return {
        key,
        index: Math.floor(index / 2) + 1,
        label,
        kind: key.startsWith('t_r') ? 'run' : 'station',
        fastest: stat?.fastest,
        average: stat?.average,
        slowest: stat?.slowest,
      };
    });
  }, [selectedProfile]);

  const raceTrendData = useMemo(() => {
    const races = (selectedProfile?.recentRaces ?? [])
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
          event: `${race.location} ${race.date_start?.slice(2, 4) ?? ''}`.trim() || `Race ${index + 1}`,
          total: race.t_total ?? 0,
        }));

      return {
        key,
        label: categoryLabels[key],
        chartConfig: {
          total: { label: categoryLabels[key], color: categoryChartColors[key] },
        },
        yDomain: buildTrendDomain(rows.map((row) => row.total)),
        rows,
      };
    });

    return {
      categoryCharts,
    };
  }, [selectedProfile]);

  const bestTotalRankCards = useMemo(() => buildRankCards(selectedProfile?.recentRaces ?? [], 'rank'), [selectedProfile]);
  const bestAgeGroupRankCards = useMemo(() => buildRankCards(selectedProfile?.recentRaces ?? [], 'rank_ag'), [selectedProfile]);
  const selectedRaceRadar = useMemo((): RadarMetricPoint[] | null => {
    if (!selectedRace || !selectedProfile) return null;

    // Prefer field-wide percentiles from result stats (score = 100 - topPercent)
    if (resultStats) {
      const ss = resultStats.stationStats ?? {};
      const ms = resultStats.metricStats ?? {};
      const points: RadarMetricPoint[] = [];

      if (ms.runs?.topPercent !== undefined) {
        points.push({ label: 'Running', score: Math.max(5, Math.min(99, 100 - ms.runs.topPercent)) });
      }
      const stationPairs: Array<[string, HyresultMetricStat | undefined]> = [
        [stationDefs[0].label, ss.w1], [stationDefs[1].label, ss.w2],
        [stationDefs[2].label, ss.w3], [stationDefs[3].label, ss.w4],
        [stationDefs[4].label, ss.w5], [stationDefs[5].label, ss.w6],
        ['F.Lunges', ss.w7], [stationDefs[7].label, ss.w8],
      ];
      for (const [label, stat] of stationPairs) {
        if (stat?.topPercent !== undefined) {
          points.push({ label, score: Math.max(5, Math.min(99, 100 - stat.topPercent)) });
        }
      }
      if (points.length >= 3) return points;
    }

    // Fall back to PB-based scoring
    const stats = (selectedProfile.splitStats ?? []) as Array<{ key: string; fastest?: number; average?: number }>;
    const points = buildRaceRadar(selectedRace, stats);
    return points.length >= 3 ? points : null;
  }, [selectedRace, selectedProfile, resultStats]);

  const selectedRaceStationTiles = useMemo((): RaceStationTile[] => {
    if (!selectedRace || !selectedProfile) return [];
    const stats = (selectedProfile.splitStats ?? []) as Array<{ key: string; fastest?: number; average?: number }>;
    const ss = resultStats?.stationStats;
    const stationStatsByKey: Record<string, HyresultMetricStat | undefined> = {
      t_w1: ss?.w1, t_w2: ss?.w2, t_w3: ss?.w3, t_w4: ss?.w4,
      t_w5: ss?.w5, t_w6: ss?.w6, t_w7: ss?.w7, t_w8: ss?.w8,
    };

    return stationDefs
      .map((def) => {
        const time = readRaceMetric(selectedRace, def.key);
        if (!time) return null;
        const splitStat = stats.find((s) => s.key === String(def.key));
        const fieldStat = stationStatsByKey[String(def.key)];
        return {
          key: String(def.key),
          label: def.label,
          time,
          pbTime: splitStat?.fastest,
          avgTime: splitStat?.average,
          rank: fieldStat?.rank,
          sampleSize: fieldStat?.n_total,
          topPercent: fieldStat?.topPercent,
        } as RaceStationTile;
      })
      .filter((tile): tile is RaceStationTile => tile !== null);
  }, [selectedRace, selectedProfile, resultStats]);

  const handleSearch = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter your name to search HYRESULT.');
      return;
    }

    if (isOffline) {
      setError('No connection. Connect to the internet to search HYRESULT.');
      return;
    }

    setSearching(true);
    setSavedMessage(null);
    setError(null);
    try {
      const nextCandidates = await searchHyresultAthletes(trimmed);
      setCandidates(nextCandidates);

      if (nextCandidates.length === 0) {
        setError('No HYRESULT athlete pages were found for that name.');
      } else if (nextCandidates.length === 1) {
        await handleSelectCandidate(nextCandidates[0]);
      }
    } catch (searchError) {
      setError(searchError instanceof Error ? searchError.message : 'HYRESULT search failed.');
    } finally {
      setSearching(false);
    }
  };

  const persistHyresultProfile = (nextHyresultProfile: HyresultAthleteProfile) => {
    const normalizedProfile = normalizeHyresultProfile(nextHyresultProfile) ?? nextHyresultProfile;
    setName(normalizedProfile.name);
    setProfile((current) => {
      const nextProfile: UserProfile = {
        ...(current ?? loadStoredProfile() ?? { gender: 'male' as const }),
        name: normalizedProfile.name,
        hyresultProfile: normalizedProfile,
      };
      saveStoredProfile(nextProfile);
      return nextProfile;
    });
  };

  const handleSelectCandidate = async (candidate: HyresultAthleteCandidate) => {
    if (isOffline) {
      setError('No connection. Connect to the internet to load athlete stats.');
      return;
    }

    setLoadingProfile(true);
    setError(null);
    setSavedMessage(null);
    try {
      const nextHyresultProfile = await fetchHyresultAthleteProfile(candidate.url);
      persistHyresultProfile(nextHyresultProfile);
      setCandidates([]);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not load athlete stats.');
    } finally {
      setLoadingProfile(false);
    }
  };

  const handleRefresh = async () => {
    if (!selectedProfile?.url) return;
    setLoadingProfile(true);
    setSavedMessage(null);
    setError(null);
    try {
      const refreshedProfile = await fetchHyresultAthleteProfile(selectedProfile.url);
      persistHyresultProfile(refreshedProfile);
      setSavedMessage('HYRESULT stats updated.');
    } catch (refreshError) {
      setError(refreshError instanceof Error ? refreshError.message : 'Could not update athlete stats.');
    } finally {
      setLoadingProfile(false);
    }
  };

  const handleImport = () => {
    if (!profile || !selectedProfile) return;
    const nextProfile = importProfileStats(profile, selectedProfile, name);
    saveStoredProfile(nextProfile);
    setProfile(nextProfile);
    setSavedMessage('HYRESULT stats imported into your training profile.');
  };

  return (
    <div className="min-h-[100dvh] px-4 pb-24 pt-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-start gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} aria-label="Back">
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              HYRESULT sync
            </div>
            <h1 className="mt-3 font-heading text-3xl text-foreground">HYRESULT Athlete Stats</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Search your athlete page, pick the correct result if names overlap, then review race history, personal bests, and split analytics on a dedicated screen.
            </p>
          </div>
        </div>

        {isOffline && (
          <Alert variant="destructive" className="border-destructive/40 bg-destructive/5">
            <CloudOff className="h-4 w-4" />
            <AlertTitle>No connection</AlertTitle>
            <AlertDescription>Connect to the internet to search HYRESULT and load athlete analytics.</AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert variant="destructive" className="border-destructive/40 bg-destructive/5">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>HYRESULT lookup failed</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {savedMessage && (
          <Alert className="border-primary/30 bg-primary/5 text-foreground">
            <Sparkles className="h-4 w-4 text-primary" />
            <AlertTitle>Profile updated</AlertTitle>
            <AlertDescription>{savedMessage}</AlertDescription>
          </Alert>
        )}

        <section className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="gradient-card rounded-3xl border border-border/50 p-5 shadow-card">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              <UserRoundSearch className="h-3.5 w-3.5 text-primary" />
              Find athlete
            </div>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <Input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Davide Liu"
                autoComplete="name"
                className="h-12 border-border/50 bg-background/60"
              />
              <Button type="button" variant="hero" className="h-12 min-w-44" disabled={searching || loadingProfile || isOffline} onClick={handleSearch}>
                {searching ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                {searching ? 'Searching...' : 'Find Athlete'}
              </Button>
              <Button type="button" variant="outline" className="h-12 min-w-36" disabled={loadingProfile || isOffline || !selectedProfile?.url} onClick={handleRefresh}>
                {loadingProfile ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Clock3 className="mr-2 h-4 w-4" />}
                Update
              </Button>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {[
                { label: 'Saved name', value: profile?.name || 'Add your name' },
                { label: 'Current HYRESULT athlete', value: selectedProfile?.name || 'Not linked' },
                { label: 'Last imported open PB', value: formatSeconds(profile?.hyroxOpenPB) },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl border border-border/50 bg-background/60 p-3">
                  <div className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{item.label}</div>
                  <div className="mt-1 text-sm font-semibold text-foreground">{item.value}</div>
                </div>
              ))}
            </div>

            {candidates.length > 1 && (
              <div className="mt-5 space-y-3">
                <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Choose the right athlete</div>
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
                          <div className="mt-1 text-xs text-muted-foreground">{[candidate.nationality, candidate.summary].filter(Boolean).join(' • ')}</div>
                          <div className="mt-2 text-xs text-muted-foreground">{buildRaceSubtitle(candidate)}</div>
                        </div>
                        <div className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                          Open
                          <ArrowRight className="h-3.5 w-3.5" />
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-border/50 bg-[radial-gradient(circle_at_top,_rgba(249,115,22,0.16),_transparent_60%),linear-gradient(180deg,rgba(24,24,27,0.98),rgba(12,10,9,0.98))] p-5 shadow-card">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary/90">
              <Trophy className="h-3.5 w-3.5" />
              Athlete summary
            </div>

            {selectedProfile ? (
              <div className="mt-4 space-y-5">
                <div>
                  <div className="text-2xl font-heading text-white">{selectedProfile.name}</div>
                  <div className="mt-1 text-sm text-white/70">{[selectedProfile.nationality, selectedProfile.summary].filter(Boolean).join(' • ')}</div>
                  <a href={selectedProfile.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                    <Link2 className="h-3.5 w-3.5" />
                    View source on HYRESULT
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'Races', value: selectedProfile.races },
                    { label: 'Divisions', value: selectedProfile.divisions },
                    { label: 'Seasons', value: selectedProfile.seasons },
                    { label: 'Partners', value: selectedProfile.partners },
                  ].map((item) => (
                    <div key={item.label} className="rounded-2xl border border-white/10 bg-white/5 p-3">
                      <div className="text-[11px] uppercase tracking-[0.18em] text-white/55">{item.label}</div>
                      <div className="mt-1 text-xl font-semibold text-white">{item.value}</div>
                    </div>
                  ))}
                </div>

                <Button type="button" variant="hero" className="h-12 w-full" onClick={handleImport}>
                  Import Into Training Profile
                </Button>
              </div>
            ) : (
              <div className="mt-5 rounded-2xl border border-dashed border-white/15 bg-white/5 p-6 text-sm text-white/65">
                Search an athlete to unlock race history, PB summaries, and charts here.
              </div>
            )}
          </div>
        </section>

        {selectedProfile && (
          <section className="space-y-4">
            <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as StatsSubpage)}>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">What to show</div>
                  <h2 className="mt-1 font-heading text-2xl text-foreground">Stats subpages</h2>
                </div>
                <div className="overflow-x-auto">
                  <TabsList className="inline-flex h-auto w-max min-w-full justify-start gap-6 rounded-none border-b border-border/40 bg-transparent p-0">
                    <TabsTrigger value="races" className="rounded-none border-b-2 border-transparent px-0 pb-3 pt-0 text-lg font-medium text-muted-foreground shadow-none transition-colors data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none">Races</TabsTrigger>
                    <TabsTrigger value="personal-bests" className="rounded-none border-b-2 border-transparent px-0 pb-3 pt-0 text-lg font-medium text-muted-foreground shadow-none transition-colors data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none">PBs</TabsTrigger>
                    <TabsTrigger value="timings" className="rounded-none border-b-2 border-transparent px-0 pb-3 pt-0 text-lg font-medium text-muted-foreground shadow-none transition-colors data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none">Timings</TabsTrigger>
                  </TabsList>
                </div>
              </div>

              <TabsContent value="races" className="mt-6 space-y-4">
                <div className="grid gap-3">
                  {selectedProfile.recentRaces.map((race) => (
                    <button
                      key={`${race.idp}-${race.date_start ?? ''}`}
                      type="button"
                      onClick={() => setSelectedRace(race)}
                      className="gradient-card w-full overflow-hidden rounded-2xl border border-border/50 px-4 py-3 text-left shadow-card transition-colors hover:border-primary/40 hover:bg-background/90 sm:px-5 sm:py-4"
                    >
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 sm:gap-4">
                        <div className="min-w-0 flex-1">
                          <div className="break-words text-[1.15rem] font-semibold leading-tight text-foreground sm:text-[1.35rem]">{race.name || race.location}</div>
                          <div className="mt-1 break-words text-lg leading-tight text-muted-foreground/95">{buildRaceCategoryLine(race)}</div>
                          {buildRacePartnerLine(race, selectedProfile.knownPartners) && (
                            <div className="mt-2 break-words text-base leading-tight text-foreground/82">{buildRacePartnerLine(race, selectedProfile.knownPartners)}</div>
                          )}
                        </div>
                        <div className="max-w-[38vw] shrink-0 text-right sm:max-w-none">
                          <div className="whitespace-nowrap font-mono text-[1.05rem] font-medium tracking-[0.04em] text-foreground sm:text-[1.3rem]">{formatSeconds(race.t_total ?? undefined)}</div>
                          <div className="mt-1 text-[1.05rem] leading-none text-muted-foreground">{typeof race.rank === 'number' ? `#${race.rank}` : '—'}</div>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-col gap-2 border-t border-border/30 pt-3 text-xs uppercase tracking-[0.16em] text-muted-foreground sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-3">
                        <div className="min-w-0 truncate">{race.location || 'Location unavailable'}</div>
                        <div className="text-left sm:text-right">{formatDate(race.date_start)}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="personal-bests" className="mt-6 grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
                <div className="space-y-6 xl:col-span-2">
                  <div className="space-y-3">
                    <div>
                      <h3 className="font-heading text-xl text-foreground">Personal Bests</h3>
                    </div>
                    <div className="gradient-card overflow-hidden rounded-[26px] border border-border/50 shadow-card">
                      {selectedProfile.personalBests.map((pb) => (
                        <div key={`${pb.division}-${pb.gender}`} className="flex items-center gap-3 border-b border-border/40 px-4 py-4 last:border-b-0 sm:px-5">
                          <div className="min-w-0 flex-1">
                            <div className="text-xl font-medium text-foreground">{`${pb.division} ${pb.gender}`}</div>
                            <div className="mt-1 text-sm text-muted-foreground">{[pb.location, pb.year].filter(Boolean).join(' ')}</div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="rounded-full bg-secondary px-4 py-1.5 font-mono text-lg font-semibold text-foreground shadow-sm">
                              {pb.formattedTime}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-6 xl:grid-cols-2">
                    <div className="space-y-3">
                      <div>
                        <h3 className="font-heading text-xl text-foreground">Best Ranks (Total)</h3>
                      </div>
                      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                        {bestTotalRankCards.length > 0 ? bestTotalRankCards.map((card) => (
                          <div key={`total-${card.key}`} className="gradient-card relative flex min-h-[148px] w-full flex-col items-center justify-center rounded-[22px] border border-border/60 px-2 py-4 text-center shadow-card sm:min-h-36 sm:px-4 sm:py-5">
                            <div className="font-heading text-4xl leading-none text-foreground sm:text-5xl">{formatRankValue(card.value)}</div>
                            <div className="mt-5 text-xs font-semibold uppercase tracking-[0.04em] text-foreground sm:mt-6 sm:text-base">{card.label}</div>
                            {card.count > 1 && (
                              <div className="absolute bottom-2 right-0 z-10 translate-x-1/3 rounded-full border border-border/60 bg-background px-2 py-0.5 text-[11px] font-semibold text-foreground shadow-sm sm:bottom-3 sm:px-2.5 sm:py-1 sm:text-xs">
                                x{card.count}
                              </div>
                            )}
                          </div>
                        )) : (
                          <div className="rounded-2xl bg-secondary/30 p-4 text-sm text-muted-foreground">No total rank history available yet.</div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <h3 className="font-heading text-xl text-foreground">Best Ranks (Age Group)</h3>
                      </div>
                      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                        {bestAgeGroupRankCards.length > 0 ? bestAgeGroupRankCards.map((card) => (
                          <div key={`age-${card.key}`} className="gradient-card relative flex min-h-[148px] w-full flex-col items-center justify-center rounded-[22px] border border-border/60 px-2 py-4 text-center shadow-card sm:min-h-36 sm:px-4 sm:py-5">
                            <div className="font-heading text-4xl leading-none text-foreground sm:text-5xl">{formatRankValue(card.value)}</div>
                            <div className="mt-5 text-xs font-semibold uppercase tracking-[0.04em] text-foreground sm:mt-6 sm:text-base">{card.label}</div>
                            {card.count > 1 && (
                              <div className="absolute bottom-2 right-0 z-10 translate-x-1/3 rounded-full border border-border/60 bg-background px-2 py-0.5 text-[11px] font-semibold text-foreground shadow-sm sm:bottom-3 sm:px-2.5 sm:py-1 sm:text-xs">
                                x{card.count}
                              </div>
                            )}
                          </div>
                        )) : (
                          <div className="rounded-2xl bg-secondary/30 p-4 text-sm text-muted-foreground">No age-group rank history available yet.</div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <h3 className="font-heading text-xl text-foreground">Category Trends</h3>
                    </div>
                    {raceTrendData.categoryCharts.length > 0 ? (
                      <div className="grid gap-4 xl:grid-cols-2">
                        {raceTrendData.categoryCharts.map((chart) => (
                          <div key={chart.key} className="gradient-card rounded-[26px] border border-border/50 p-4 shadow-card">
                            <div className="mb-3">
                              <div className="text-base font-semibold text-foreground">{chart.label}</div>
                              <div className="text-xs text-muted-foreground">{chart.rows.length} race results</div>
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
                      <div className="rounded-2xl bg-secondary/30 p-4 text-sm text-muted-foreground">Category trend appears once one category has at least two race results to compare.</div>
                    )}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="timings" className="mt-6 -mx-4 sm:mx-0">
                <div className="overflow-x-auto px-4 sm:px-0">
                  <div className="min-w-full">
                    <div className="grid grid-cols-[minmax(120px,1.5fr)_72px_72px_72px] items-center gap-2 px-2 py-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground sm:grid-cols-[minmax(220px,2fr)_92px_92px_92px] sm:gap-4 sm:px-4">
                      <div>Split</div>
                      <div className="text-right">Fastest</div>
                      <div className="text-right">Average</div>
                      <div className="text-right">Slowest</div>
                    </div>

                    {timingRows.map((row) => (
                      <div
                        key={row.key}
                        className={row.kind === 'station'
                          ? 'grid grid-cols-[minmax(136px,1.7fr)_72px_72px_72px] items-center gap-2 bg-secondary/35 px-2 py-3 sm:grid-cols-[minmax(220px,2fr)_92px_92px_92px] sm:gap-4 sm:px-4 sm:py-4'
                          : 'grid grid-cols-[minmax(136px,1.7fr)_72px_72px_72px] items-center gap-2 px-2 py-3 sm:grid-cols-[minmax(220px,2fr)_92px_92px_92px] sm:gap-4 sm:px-4 sm:py-4'}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className={row.kind === 'run' ? 'inline-flex h-9 min-w-9 items-center justify-center rounded-xl bg-secondary text-foreground text-sm font-semibold' : 'inline-flex h-9 min-w-9 items-center justify-center rounded-xl bg-primary/15 text-primary text-sm font-semibold'}>
                            {row.index}
                          </div>
                          <div className="min-w-0 max-w-[8.5rem] text-sm font-medium leading-tight text-foreground whitespace-normal break-words sm:max-w-none sm:text-base">
                            {row.label}
                          </div>
                        </div>
                        <div className="text-right font-mono text-sm text-foreground sm:text-base">{formatSeconds(row.fastest)}</div>
                        <div className="text-right font-mono text-sm text-foreground sm:text-base">{formatSeconds(row.average)}</div>
                        <div className="text-right font-mono text-sm text-foreground sm:text-base">{formatSeconds(row.slowest)}</div>
                      </div>
                    ))}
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
                        {[selectedRace.division, categoryLabel(selectedRace), selectedRace.agegroup]
                          .filter(Boolean)
                          .join(' / ')}
                      </div>
                      <DialogTitle className="font-heading text-3xl leading-none text-foreground sm:text-4xl">
                        {selectedRace.location}
                      </DialogTitle>
                      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                        <span>{formatDate(selectedRace.date_start)}</span>
                      </div>
                      {buildRacePartnerLine(selectedRace, selectedProfile?.knownPartners) && (
                        <div className="text-sm text-muted-foreground/85">
                          {buildRacePartnerLine(selectedRace, selectedProfile?.knownPartners)}
                        </div>
                      )}
                    </div>
                    <DialogClose asChild>
                      <button
                        type="button"
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border/70 bg-background/80 text-2xl leading-none text-muted-foreground transition-colors hover:text-foreground"
                        aria-label="Close"
                      >
                        ×
                      </button>
                    </DialogClose>
                  </div>
                </DialogHeader>

                <div className="space-y-6">
                  {/* ── Race Stats ─────────────────────────────────────── */}
                  <div className="space-y-3">
                    <h3 className="font-heading text-xl text-foreground">Race Stats</h3>
                    <div className="grid grid-cols-2 gap-3">
                      {([
                        { label: 'Total Time', key: 't_total' as keyof HyresultRaceResult, color: '#eab308', statKey: 'total' },
                        { label: 'Runs', key: 't_ra' as keyof HyresultRaceResult, color: '#ff3b6b', statKey: 'runs' },
                        { label: 'Workouts', key: 't_wa' as keyof HyresultRaceResult, color: '#6366f1', statKey: 'workouts' },
                        { label: 'Roxzone', key: 't_rx' as keyof HyresultRaceResult, color: '#06b6d4', statKey: 'roxzone' },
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
                                  <span>#{rank}{nTotal ? ` of ${nTotal}` : ' overall'}</span>
                                )}
                                {topPct !== undefined && (
                                  <span className="font-semibold" style={{ color: item.color }}>top {formatPercent(topPct)}</span>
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
                          <h3 className="font-heading text-xl text-foreground">Performance Radar</h3>
                          <p className="mt-1 text-sm text-muted-foreground">Percentiles based on all athletes in this race division.</p>
                        </div>
                        <div className="gradient-card rounded-[26px] border border-border/50 p-4 shadow-card">
                          <ChartContainer config={{ score: { label: 'Performance', color: '#f5df4d' } }} className="h-[300px] w-full aspect-auto">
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
                          <h3 className="font-heading text-xl text-foreground">Workout Summary</h3>
                          <p className="mt-1 text-sm text-muted-foreground">Station-focused totals from this race.</p>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                          {(() => {
                            const stationTimes = selectedRaceStationTiles.map((t) => t.time);
                            const workoutTotal = readRaceMetric(selectedRace!, 't_wa') ?? (stationTimes.length > 0 ? stationTimes.reduce((s, v) => s + v, 0) : undefined);
                            const workoutAverage = stationTimes.length > 0 ? stationTimes.reduce((s, v) => s + v, 0) / stationTimes.length : undefined;
                            const totalTime = readRaceMetric(selectedRace!, 't_total');
                            const workoutRatio = workoutTotal && totalTime ? (workoutTotal / totalTime) * 100 : undefined;
                            return [
                              { label: 'Workout Total', value: formatSeconds(workoutTotal) },
                              { label: 'Workout Average', value: formatSeconds(workoutAverage) },
                              { label: 'Workout Ratio', value: workoutRatio ? `${workoutRatio.toFixed(1)}%` : '—' },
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
                      <h3 className="font-heading text-xl text-foreground">Station Breakdown</h3>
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
                                    <span>#{tile.rank}{tile.sampleSize ? ` of ${tile.sampleSize}` : ''}</span>
                                  )}
                                  {tile.rank !== undefined && tile.topPercent !== undefined && <span> &middot; </span>}
                                  {tile.topPercent !== undefined && <span>top {formatPercent(tile.topPercent)}</span>}
                                </div>
                              )}
                              {pbDelta !== undefined && (
                                <div className={`mt-0.5 text-[11px] font-medium ${pbDelta > 0 ? 'text-red-400' : pbDelta < 0 ? 'text-green-400' : 'text-yellow-400'}`}>
                                  {pbDelta === 0 ? '★ PB' : `${pbDelta > 0 ? '+' : '-'}${formatSeconds(Math.abs(pbDelta))} vs PB`}
                                </div>
                              )}
                              {avgDelta !== undefined && (
                                <div className={`mt-0.5 text-[11px] font-medium ${avgDelta > 0 ? 'text-red-400/90' : avgDelta < 0 ? 'text-green-400/90' : 'text-muted-foreground'}`}>
                                  {avgDelta === 0 ? 'avg' : `${avgDelta > 0 ? '+' : '-'}${formatSeconds(Math.abs(avgDelta))} vs avg`}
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
    </div>
  );
};

export default HyresultAthletePage;