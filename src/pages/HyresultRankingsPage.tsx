import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, RefreshCw } from 'lucide-react';
import { BottomNav, TabType } from '@/components/BottomNav';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';
import { fetchHyresultRankingOptions, fetchHyresultRankingTable } from '@/lib/hyresult';
import { getHyresultFlagUrl } from '@/lib/hyresultFlags';
import { HyresultRankingDivisionOption, HyresultRankingEntry, HyresultRankingGender, HyresultRankingTable } from '@/types';

type TranslateFn = (key: string, params?: Record<string, string | number>) => string;

type RankingOptionsCache = {
  updatedAt: string;
  data: HyresultRankingDivisionOption[];
};

const RANKING_OPTIONS_STORAGE_KEY = 'hyrox-results-ranking-options';
const RANKING_TABLE_STORAGE_PREFIX = 'hyrox-results-ranking-table-';

function readLocalStorage<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) as T : null;
  } catch {
    return null;
  }
}

function writeLocalStorage<T>(key: string, value: T) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors.
  }
}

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

function formatRankingText(value: string, language: 'en' | 'zh', t: TranslateFn): string {
  if (language !== 'zh') return value;

  return value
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

function genderLabel(gender: HyresultRankingGender, language: 'en' | 'zh', t: TranslateFn): string {
  if (language !== 'zh') {
    if (gender === 'women') return 'Women';
    if (gender === 'mixed') return 'Mixed';
    return 'Men';
  }

  if (gender === 'women') return t('results.source.women');
  if (gender === 'mixed') return t('results.source.mixed');
  return t('results.source.men');
}

function sortGender(left: HyresultRankingGender, right: HyresultRankingGender): number {
  const order: HyresultRankingGender[] = ['men', 'women', 'mixed'];
  return order.indexOf(left) - order.indexOf(right);
}

function isTeamRanking(slug?: string | null): boolean {
  const value = `${slug ?? ''}`.toLowerCase();
  return value.includes('doubles') || value.includes('relay');
}

function getAthleteSlugFromUrl(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.pathname.split('/').filter(Boolean).pop() ?? '';
  } catch {
    return url.split('/').filter(Boolean).pop() ?? '';
  }
}

const HyresultRankingsPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { rankingSlug } = useParams<{ rankingSlug?: string }>();
  const { t, language } = useLanguage();
  const [isOffline, setIsOffline] = useState(() => !navigator.onLine);
  const [error, setError] = useState<string | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [rankingOptions, setRankingOptions] = useState<HyresultRankingDivisionOption[]>(() => (
    readLocalStorage<RankingOptionsCache>(RANKING_OPTIONS_STORAGE_KEY)?.data ?? []
  ));
  const [rankingOptionsUpdatedAt, setRankingOptionsUpdatedAt] = useState<string | null>(() => (
    readLocalStorage<RankingOptionsCache>(RANKING_OPTIONS_STORAGE_KEY)?.updatedAt ?? null
  ));
  const [rankingTable, setRankingTable] = useState<HyresultRankingTable | null>(() => (
    rankingSlug ? readLocalStorage<HyresultRankingTable>(`${RANKING_TABLE_STORAGE_PREFIX}${rankingSlug}`) : null
  ));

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

  const loadOverview = useCallback(async (forceRefresh = false) => {
    if (isOffline && forceRefresh) {
      setError(t('results.rankings.offline'));
      return;
    }

    setOverviewLoading(true);
    if (forceRefresh) setError(null);

    try {
      const nextOptions = await fetchHyresultRankingOptions();
      const updatedAt = new Date().toISOString();
      setRankingOptions(nextOptions);
      setRankingOptionsUpdatedAt(updatedAt);
      writeLocalStorage<RankingOptionsCache>(RANKING_OPTIONS_STORAGE_KEY, { updatedAt, data: nextOptions });
    } catch {
      setError(t(forceRefresh ? 'results.rankings.error.refresh' : 'results.rankings.error.load'));
    } finally {
      setOverviewLoading(false);
    }
  }, [isOffline, t]);

  const loadDetail = useCallback(async (slug: string, forceRefresh = false) => {
    if (isOffline && forceRefresh) {
      setError(t('results.rankings.offline'));
      return;
    }

    setDetailLoading(true);
    if (forceRefresh) setError(null);

    try {
      const nextTable = await fetchHyresultRankingTable(slug);
      setRankingTable(nextTable);
      writeLocalStorage<HyresultRankingTable>(`${RANKING_TABLE_STORAGE_PREFIX}${slug}`, nextTable);
    } catch {
      setError(t(forceRefresh ? 'results.rankings.error.refresh' : 'results.rankings.error.load'));
    } finally {
      setDetailLoading(false);
    }
  }, [isOffline, t]);

  useEffect(() => {
    const cachedOptions = readLocalStorage<RankingOptionsCache>(RANKING_OPTIONS_STORAGE_KEY);
    if (cachedOptions) {
      setRankingOptions(cachedOptions.data ?? []);
      setRankingOptionsUpdatedAt(cachedOptions.updatedAt ?? null);
    }

    if (!cachedOptions && !isOffline) {
      void loadOverview(false);
    }
  }, [isOffline, loadOverview]);

  useEffect(() => {
    if (!rankingSlug) {
      setRankingTable(null);
      return;
    }

    const cachedTable = readLocalStorage<HyresultRankingTable>(`${RANKING_TABLE_STORAGE_PREFIX}${rankingSlug}`);
    if (cachedTable) {
      setRankingTable(cachedTable);
    }

    if (!cachedTable && !isOffline) {
      void loadDetail(rankingSlug, false);
    }
  }, [rankingSlug, isOffline, loadDetail]);

  const groupedOptions = useMemo(() => {
    const grouped = new Map<string, HyresultRankingDivisionOption[]>();

    for (const option of rankingOptions) {
      if (option.slug.includes('pro')) continue;
      const key = option.division;
      const existing = grouped.get(key) ?? [];
      existing.push(option);
      grouped.set(key, existing);
    }

    return Array.from(grouped.entries())
      .map(([division, options]) => ({
        division,
        options: options.slice().sort((left, right) => sortGender(left.gender, right.gender)),
      }));
  }, [rankingOptions]);

  const selectedLabel = rankingTable?.label
    ? formatRankingText(rankingTable.label, language, t)
    : rankingSlug
      ? formatRankingText(rankingSlug.replace(/-/g, ' '), language, t)
      : null;
  const showTeamNames = isTeamRanking(rankingSlug);

  const updatedAt = rankingSlug ? rankingTable?.updatedAt : rankingOptionsUpdatedAt;

  const handleRefresh = async () => {
    if (rankingSlug) {
      await loadDetail(rankingSlug, true);
      return;
    }

    await loadOverview(true);
  };

  const handleBottomNavChange = (tab: TabType) => {
    if (tab === 'results') {
      navigate('/profile/hyresult');
      return;
    }

    navigate('/', { state: { tab } });
  };

  const openAthlete = (entry: HyresultRankingEntry) => {
    const athleteSlug = getAthleteSlugFromUrl(entry.athleteUrl);
    if (!athleteSlug) return;

    navigate(`/profile/hyresult/athlete/${encodeURIComponent(athleteSlug)}`, {
      state: {
        athleteName: entry.athleteName,
        athleteUrl: entry.athleteUrl,
        nationality: entry.countryName,
        returnTo: `${location.pathname}${location.search}${location.hash}`,
      },
    });
  };

  return (
    <div className="min-h-[100dvh] px-4 pb-24 pt-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="ghost"
              className="h-10 rounded-full px-3"
              onClick={() => navigate(rankingSlug ? '/profile/hyresult/rankings' : '/profile/hyresult')}
            >
                <ArrowLeft className="h-4 w-4" />
                {t('common.back')}
            </Button>
            {rankingSlug && (
              <Button
                type="button"
                variant="outline"
                className="h-10 min-w-[120px] rounded-full gap-2 px-5 font-normal normal-case tracking-normal"
                disabled={overviewLoading || detailLoading}
                onClick={handleRefresh}
              >
                <RefreshCw className={overviewLoading || detailLoading ? "animate-spin" : ""} />
                {t('results.rankings.refresh')}
              </Button>
            )}
          </div>
          <div className="min-w-0">
            <h1 className="font-heading text-3xl text-foreground">{selectedLabel || t('results.rankings.title')}</h1>
            {rankingSlug && (
              <div className="mt-1 text-sm text-muted-foreground">
                {t('results.rankings.updated', { time: formatTimestamp(updatedAt ?? undefined, language) })}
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
            <AlertTitle>{t('results.rankings.offline')}</AlertTitle>
            <AlertDescription>
              {rankingSlug || rankingOptions.length > 0 ? t('results.rankings.offlineCached') : t('results.rankings.offline')}
            </AlertDescription>
          </Alert>
        )}

        {rankingSlug ? (
          <section className="space-y-4">
            {rankingTable?.entries.length ? (
              <div className="overflow-hidden rounded-3xl border border-border/50 bg-background/80 shadow-card">
                {rankingTable.entries.map((entry) => (
                  <div key={`${entry.rank}-${entry.athleteUrl}`} className="grid grid-cols-[42px_minmax(0,1fr)_76px] items-center gap-3 border-b border-border/40 px-4 py-4 last:border-b-0 sm:grid-cols-[52px_minmax(0,1fr)_96px] sm:px-5">
                    <div className="text-xl font-medium text-foreground sm:text-2xl">{entry.rank}</div>
                    <div className={`min-w-0 ${showTeamNames ? 'flex' : 'flex items-center'} gap-3`}>
                      {!showTeamNames && getHyresultFlagUrl(entry.countryCode, entry.countryName) ? (
                        <img
                          src={getHyresultFlagUrl(entry.countryCode, entry.countryName) ?? undefined}
                          alt={entry.countryName || entry.countryCode || ''}
                          className="h-5 w-7 rounded-[2px] object-cover sm:h-6 sm:w-8"
                        />
                      ) : !showTeamNames ? (
                        <div className="h-5 w-7 rounded-[2px] bg-secondary sm:h-6 sm:w-8" />
                      ) : null}
                      <button
                        type="button"
                        className={showTeamNames
                          ? 'text-left text-base font-semibold leading-snug text-foreground transition-colors hover:text-primary whitespace-normal break-words sm:text-[1.05rem]'
                          : 'truncate text-left text-base font-semibold text-foreground transition-colors hover:text-primary sm:text-[1.05rem]'}
                        onClick={() => openAthlete(entry)}
                      >
                        {entry.athleteName}
                      </button>
                    </div>
                    <div className="text-right font-mono text-lg font-semibold text-foreground sm:text-[1.15rem]">{entry.formattedTime || '—'}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl bg-secondary/30 p-4 text-sm text-muted-foreground">{t('results.rankings.noEntries')}</div>
            )}
          </section>
        ) : groupedOptions.length > 0 ? (
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {groupedOptions.map((group) => (
              <div key={group.division} className="gradient-card rounded-3xl border border-border/50 p-5 shadow-card">
                <div className="text-lg font-semibold text-foreground">{formatRankingText(group.division, language, t)}</div>
                <div className="mt-4 flex flex-wrap gap-3">
                  {group.options.map((option) => (
                    <Button
                      key={option.slug}
                      type="button"
                      variant="outline"
                      className="h-11 rounded-full px-5"
                      onClick={() => navigate(`/profile/hyresult/rankings/${option.slug}`)}
                    >
                      {genderLabel(option.gender, language, t)}
                    </Button>
                  ))}
                </div>
              </div>
            ))}
          </section>
        ) : (
          <div className="rounded-2xl bg-secondary/30 p-4 text-sm text-muted-foreground">
            {overviewLoading ? t('common.loading') : t('results.rankings.empty')}
          </div>
        )}
      </div>

      <BottomNav activeTab="results" onTabChange={handleBottomNavChange} />
    </div>
  );
};

export default HyresultRankingsPage;
