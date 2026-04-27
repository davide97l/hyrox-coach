import { HyresultAthleteProfile, HyresultRaceResult, HyroxStationTimes } from '@/types';

type StationKey = keyof HyroxStationTimes;

const stationFieldMap: Array<{ raceKey: keyof HyresultRaceResult; stationKey: StationKey }> = [
  { raceKey: 't_w1', stationKey: 'skiErg' },
  { raceKey: 't_w2', stationKey: 'sledPush' },
  { raceKey: 't_w3', stationKey: 'sledPull' },
  { raceKey: 't_w4', stationKey: 'burpeeBroadJump' },
  { raceKey: 't_w5', stationKey: 'rowing' },
  { raceKey: 't_w6', stationKey: 'farmersCarry' },
  { raceKey: 't_w7', stationKey: 'lunges' },
  { raceKey: 't_w8', stationKey: 'wallBalls' },
];

function getStationImportPriority(race: Pick<HyresultRaceResult, 'division' | 'championship'>): number | null {
  const division = `${race.division ?? ''}`.toUpperCase();
  const championship = `${race.championship ?? ''}`.toUpperCase();
  const combined = `${division} ${championship}`.trim();

  if (combined.includes('RELAY')) return 2;
  if (combined.includes('DOUBLES')) return 3;
  if (combined.includes('HYROX PRO')) return 0;
  if (combined.includes('HYROX')) return 1;
  return null;
}

function getRaceMetric(race: HyresultRaceResult, key: keyof HyresultRaceResult): number | undefined {
  const value = race[key];
  return typeof value === 'number' && value > 0 ? value : undefined;
}

function buildStationTimesFromRaces(races: HyresultRaceResult[]): HyroxStationTimes | undefined {
  const stationTimes: HyroxStationTimes = {};

  for (const { raceKey, stationKey } of stationFieldMap) {
    const values = races
      .map((race) => getRaceMetric(race, raceKey))
      .filter((value): value is number => typeof value === 'number' && value > 0);

    if (values.length === 0) continue;
    stationTimes[stationKey] = Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
  }

  return Object.keys(stationTimes).length > 0 ? stationTimes : undefined;
}

export function getPrioritizedHyresultStationTimes(profile: HyresultAthleteProfile): HyroxStationTimes | undefined {
  const races = profile.recentRaces ?? [];

  for (const priority of [0, 1, 2, 3]) {
    const bucketRaces = races.filter((race) => getStationImportPriority(race) === priority);
    if (bucketRaces.length === 0) continue;

    const stationTimes = buildStationTimesFromRaces(bucketRaces);
    if (stationTimes) return stationTimes;
  }

  return undefined;
}