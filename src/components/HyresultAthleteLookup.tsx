import { startTransition, useState } from 'react';
import { Activity, ExternalLink, Link2, RefreshCw, Search, Trophy, UserRoundSearch } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Input } from '@/components/ui/input';
import { HyresultAthleteCandidate, HyresultAthleteProfile } from '@/types';
import { fetchHyresultAthleteProfile, searchHyresultAthletes } from '@/lib/hyresult';
import { formatHyresultNationality } from '@/lib/hyresultFlags';

interface HyresultAthleteLookupProps {
  name: string;
  value?: HyresultAthleteProfile;
  onNameChange: (name: string) => void;
  onProfileChange: (profile: HyresultAthleteProfile | undefined) => void;
  onImportToTrainingProfile: (profile: HyresultAthleteProfile) => void;
}

function formatSeconds(value?: number): string {
  if (typeof value !== 'number' || value <= 0) return '—';

  const hours = Math.floor(value / 3600);
  const minutes = Math.floor((value % 3600) / 60);
  const seconds = value % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }

  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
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

export function HyresultAthleteLookup({
  name,
  value,
  onNameChange,
  onProfileChange,
  onImportToTrainingProfile,
}: HyresultAthleteLookupProps) {
  const [candidates, setCandidates] = useState<HyresultAthleteCandidate[]>([]);
  const [searching, setSearching] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCandidates, setShowCandidates] = useState(false);
  const [showStats, setShowStats] = useState(true);

  const handleSearch = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Enter a full name to search HYRESULT.');
      return;
    }

    setSearching(true);
    setError(null);

    try {
      const nextCandidates = await searchHyresultAthletes(trimmedName);
      startTransition(() => {
        setCandidates(nextCandidates);
        setShowCandidates(true);
      });

      if (nextCandidates.length === 0) {
        onProfileChange(undefined);
        setError('No HYRESULT athlete pages were found for that name.');
      } else if (nextCandidates.length === 1) {
        await handleSelectCandidate(nextCandidates[0]);
      }
    } catch (searchError) {
      const message = searchError instanceof Error ? searchError.message : 'HYRESULT search failed.';
      setError(message);
    } finally {
      setSearching(false);
    }
  };

  const handleSelectCandidate = async (candidate: HyresultAthleteCandidate) => {
    setLoadingProfile(true);
    setError(null);

    try {
      const profile = await fetchHyresultAthleteProfile(candidate.url);
      onProfileChange(profile);
      onNameChange(profile.name);
      setShowStats(true);
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : 'Could not load athlete stats.';
      setError(message);
    } finally {
      setLoadingProfile(false);
    }
  };

  return (
    <div className="space-y-4 rounded-xl border border-border/50 bg-secondary/20 p-4">
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
          <UserRoundSearch className="h-3.5 w-3.5 text-primary" />
          Name
        </div>
        <Input
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
          placeholder="Davide Liu"
          autoComplete="name"
        />
      </div>

      <div className="rounded-lg border border-border/50 bg-background/60 p-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-sm font-semibold text-foreground">Import HYRESULT athlete stats</div>
            <div className="text-xs text-muted-foreground">
              Search by name, choose the right athlete if there are duplicates, then view race history, PBs, and split analytics here.
            </div>
          </div>
          <Button type="button" variant="hero" className="sm:w-auto" disabled={searching || loadingProfile} onClick={handleSearch}>
            {searching ? <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
            {searching ? 'Searching...' : 'Find Athlete'}
          </Button>
        </div>

        {error && <p className="mt-3 text-xs text-destructive">{error}</p>}

        {showCandidates && candidates.length > 1 && (
          <div className="mt-4 space-y-2">
            <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Choose the right athlete</div>
            {candidates.map((candidate) => (
              <button
                key={candidate.url}
                type="button"
                className="w-full rounded-lg border border-border/50 bg-background/70 p-3 text-left transition-colors hover:border-primary/40 hover:bg-background"
                onClick={() => handleSelectCandidate(candidate)}
                disabled={loadingProfile}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-foreground">{candidate.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {[formatHyresultNationality(candidate.nationality), candidate.summary].filter(Boolean).join(' • ')}
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">{buildRaceSubtitle(candidate)}</div>
                  </div>
                  <div className="shrink-0 text-xs font-medium text-primary">Select</div>
                </div>
              </button>
            ))}
          </div>
        )}

        {value && (
          <div className="mt-4 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="text-lg font-semibold text-foreground">{value.name}</div>
                <div className="text-xs text-muted-foreground">
                  {[formatHyresultNationality(value.nationality), value.summary].filter(Boolean).join(' • ')}
                </div>
                <a
                  href={value.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  View source on HYRESULT
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              <Button
                type="button"
                variant="outline"
                className="sm:w-auto"
                onClick={() => onImportToTrainingProfile(value)}
              >
                Use For Training Profile
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { label: 'Races', value: value.races },
                { label: 'Divisions', value: value.divisions },
                { label: 'Seasons', value: value.seasons },
                { label: 'Partners', value: value.partners },
              ].map((item) => (
                <div key={item.label} className="rounded-lg border border-border/50 bg-background/70 p-3">
                  <div className="text-xs uppercase tracking-wider text-muted-foreground">{item.label}</div>
                  <div className="mt-1 text-lg font-semibold text-foreground">{item.value}</div>
                </div>
              ))}
            </div>

            <Collapsible open={showStats} onOpenChange={setShowStats}>
              <CollapsibleTrigger className="flex w-full items-center justify-between rounded-lg border border-border/50 bg-background/70 px-3 py-2 text-left">
                <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Activity className="h-4 w-4 text-primary" />
                  HYRESULT Stats
                </span>
                <span className="text-xs font-medium text-muted-foreground">{showStats ? 'Hide' : 'Show'}</span>
              </CollapsibleTrigger>

              <CollapsibleContent className="space-y-4 pt-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    <Trophy className="h-3.5 w-3.5 text-primary" />
                    Personal Bests
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {value.personalBests.map((pb) => (
                      <div key={`${pb.division}-${pb.gender}`} className="rounded-lg border border-border/50 bg-background/70 p-3">
                        <div className="text-sm font-semibold text-foreground">{pb.formattedTime}</div>
                        <div className="text-xs text-muted-foreground">
                          {pb.division} • {pb.gender}
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                          {[pb.location, pb.year, pb.ageGroup].filter(Boolean).join(' • ')}
                        </div>
                        {typeof pb.rank === 'number' && (
                          <div className="mt-1 text-xs font-medium text-primary">Rank #{pb.rank}</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Split Analytics</div>
                  <div className="space-y-2">
                    {value.splitStats.map((split) => (
                      <div key={split.key} className="rounded-lg border border-border/50 bg-background/70 p-3">
                        <div className="flex items-center justify-between gap-3">
                          <div className="text-sm font-medium text-foreground">{split.label}</div>
                          <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{split.kind}</div>
                        </div>
                        <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                          <div>
                            <div className="text-muted-foreground">Fastest</div>
                            <div className="font-medium text-foreground">{formatSeconds(split.fastest)}</div>
                          </div>
                          <div>
                            <div className="text-muted-foreground">Average</div>
                            <div className="font-medium text-foreground">{formatSeconds(split.average)}</div>
                          </div>
                          <div>
                            <div className="text-muted-foreground">Slowest</div>
                            <div className="font-medium text-foreground">{formatSeconds(split.slowest)}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Recent Races</div>
                  <div className="space-y-2">
                    {value.recentRaces.map((race) => (
                      <div key={race.idp} className="rounded-lg border border-border/50 bg-background/70 p-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-sm font-semibold text-foreground">{formatSeconds(race.t_total ?? undefined)}</div>
                            <div className="text-xs text-muted-foreground">
                              {[race.location, race.date_start?.slice(0, 4), race.division, race.gender, race.agegroup].filter(Boolean).join(' • ')}
                            </div>
                          </div>
                          <div className="text-right text-xs">
                            {typeof race.rank === 'number' && <div className="font-medium text-primary">#{race.rank}</div>}
                            {typeof race.rank_ag === 'number' && <div className="text-muted-foreground">AG #{race.rank_ag}</div>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
          </div>
        )}
      </div>
    </div>
  );
}
