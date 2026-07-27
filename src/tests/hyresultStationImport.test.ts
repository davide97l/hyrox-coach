/**
 * Tests for hyresultStationImport.ts — Station time extraction from race results
 */
import { describe, it, expect } from 'vitest';
import { getPrioritizedHyresultStationTimes } from '@/lib/hyresultStationImport';
import type { HyresultAthleteProfile, HyresultRaceResult } from '@/types';

function makeRaceResult(overrides?: Partial<HyresultRaceResult>): HyresultRaceResult {
  return {
    division: 'HYROX PRO Men',
    championship: 'World Championships',
    location: 'Chicago',
    year: 2025,
    rank: 5,
    resultUrl: 'https://hyresult.com/results/123',
    t_r1: 240,
    t_w1: 180,
    t_r2: 250,
    t_w2: 120,
    t_r3: 260,
    t_w3: 90,
    t_r4: 270,
    t_w4: 110,
    t_r5: 280,
    t_w5: 130,
    t_r6: 290,
    t_w6: 100,
    t_r7: 300,
    t_w7: 140,
    t_r8: 310,
    t_w8: 150,
    ...overrides,
  };
}

function makeProfile(races: HyresultRaceResult[]): HyresultAthleteProfile {
  return {
    name: 'Test Athlete',
    slug: 'test-athlete',
    url: 'https://hyresult.com/athletes/test-athlete',
    races: races.length,
    divisions: 2,
    seasons: 3,
    partners: 1,
    personalBests: [],
    splitStats: [],
    recentRaces: races,
  };
}

describe('getPrioritizedHyresultStationTimes', () => {
  it('returns undefined for empty races', () => {
    const profile = makeProfile([]);
    expect(getPrioritizedHyresultStationTimes(profile)).toBeUndefined();
  });

  it('returns undefined for profile with no races', () => {
    const profile = makeProfile([]);
    profile.recentRaces = undefined as unknown as HyresultRaceResult[];
    expect(getPrioritizedHyresultStationTimes(profile)).toBeUndefined();
  });

  it('extracts station times from Pro races (priority 0)', () => {
    const race = makeRaceResult({
      division: 'HYROX PRO Men',
      t_w1: 200,
      t_w2: 130,
      t_w3: 100,
      t_w4: 120,
      t_w5: 140,
      t_w6: 110,
      t_w7: 150,
      t_w8: 160,
    });
    const profile = makeProfile([race]);

    const stations = getPrioritizedHyresultStationTimes(profile);
    expect(stations).toBeDefined();
    expect(stations!.skiErg).toBe(200);
    expect(stations!.sledPush).toBe(130);
    expect(stations!.sledPull).toBe(100);
    expect(stations!.burpeeBroadJump).toBe(120);
    expect(stations!.rowing).toBe(140);
    expect(stations!.farmersCarry).toBe(110);
    expect(stations!.lunges).toBe(150);
    expect(stations!.wallBalls).toBe(160);
  });

  it('averages multiple Pro races for station times', () => {
    const race1 = makeRaceResult({
      division: 'HYROX PRO Men',
      t_w1: 200,
      t_w2: 130,
      t_w3: 100,
      t_w4: 120,
      t_w5: 140,
      t_w6: 110,
      t_w7: 150,
      t_w8: 160,
    });
    const race2 = makeRaceResult({
      division: 'HYROX PRO Men',
      t_w1: 220, // avg 210
      t_w2: 150, // avg 140
      t_w3: 120, // avg 110
      t_w4: 140, // avg 130
      t_w5: 160, // avg 150
      t_w6: 130, // avg 120
      t_w7: 170, // avg 160
      t_w8: 180, // avg 170
    });
    const profile = makeProfile([race1, race2]);

    const stations = getPrioritizedHyresultStationTimes(profile);
    expect(stations).toBeDefined();
    expect(stations!.skiErg).toBe(210);
    expect(stations!.sledPush).toBe(140);
    expect(stations!.sledPull).toBe(110);
    expect(stations!.burpeeBroadJump).toBe(130);
    expect(stations!.rowing).toBe(150);
    expect(stations!.farmersCarry).toBe(120);
    expect(stations!.lunges).toBe(160);
    expect(stations!.wallBalls).toBe(170);
  });

  it('rounds averaged station times to nearest integer', () => {
    const race1 = makeRaceResult({
      division: 'HYROX PRO Men',
      t_w1: 200,
      t_w8: 101,
    });
    const race2 = makeRaceResult({
      division: 'HYROX PRO Men',
      t_w1: 201, // avg 200.5 → 201
      t_w8: 100, // avg 100.5 → 101
    });
    const profile = makeProfile([race1, race2]);

    const stations = getPrioritizedHyresultStationTimes(profile);
    expect(stations).toBeDefined();
    expect(stations!.skiErg).toBe(201);
    expect(stations!.wallBalls).toBe(101);
  });

  it('falls back to Open races (priority 1) when no Pro races', () => {
    const race = makeRaceResult({
      division: 'HYROX Open Men',
      t_w1: 220,
      t_w2: 140,
      t_w3: 110,
      t_w4: 130,
      t_w5: 150,
      t_w6: 120,
      t_w7: 160,
      t_w8: 170,
    });
    const profile = makeProfile([race]);

    const stations = getPrioritizedHyresultStationTimes(profile);
    expect(stations).toBeDefined();
    expect(stations!.skiErg).toBe(220);
  });

  it('falls back to Relay races (priority 2) when no solo races', () => {
    const race = makeRaceResult({
      division: 'HYROX Relay Men',
      t_w1: 180,
      t_w2: 110,
      t_w3: 90,
      t_w4: 100,
      t_w5: 120,
      t_w6: 95,
      t_w7: 130,
      t_w8: 140,
    });
    const profile = makeProfile([race]);

    const stations = getPrioritizedHyresultStationTimes(profile);
    expect(stations).toBeDefined();
    expect(stations!.skiErg).toBe(180);
  });

  it('falls back to Doubles races (priority 3) when no other races', () => {
    const race = makeRaceResult({
      division: 'HYROX Doubles Men',
      t_w1: 190,
      t_w2: 120,
      t_w3: 95,
      t_w4: 105,
      t_w5: 125,
      t_w6: 100,
      t_w7: 135,
      t_w8: 145,
    });
    const profile = makeProfile([race]);

    const stations = getPrioritizedHyresultStationTimes(profile);
    expect(stations).toBeDefined();
    expect(stations!.skiErg).toBe(190);
  });

  it('prefers Pro over Open when both exist', () => {
    const proRace = makeRaceResult({
      division: 'HYROX PRO Men',
      t_w1: 200,
    });
    const openRace = makeRaceResult({
      division: 'HYROX Open Men',
      t_w1: 300,
    });
    const profile = makeProfile([openRace, proRace]);

    const stations = getPrioritizedHyresultStationTimes(profile);
    expect(stations).toBeDefined();
    expect(stations!.skiErg).toBe(200); // Pro value, not Open
  });

  it('prefers Open over Relay when both exist', () => {
    const openRace = makeRaceResult({
      division: 'HYROX Open Men',
      t_w1: 250,
    });
    const relayRace = makeRaceResult({
      division: 'HYROX Relay Men',
      t_w1: 200,
    });
    const profile = makeProfile([relayRace, openRace]);

    const stations = getPrioritizedHyresultStationTimes(profile);
    expect(stations).toBeDefined();
    expect(stations!.skiErg).toBe(250); // Open value, not Relay
  });

  it('skips races with zero/negative station times', () => {
    const race1 = makeRaceResult({
      division: 'HYROX PRO Men',
      t_w1: 0,           // zero → skipped
      t_w2: 130,
      t_w3: 100,
      t_w4: 120,
      t_w5: 140,
      t_w6: 110,
      t_w7: 150,
      t_w8: 160,
    });
    const race2 = makeRaceResult({
      division: 'HYROX PRO Men',
      t_w1: 220,         // only valid value for skiErg
      t_w2: -1,          // negative → skipped
      t_w3: 120,
      t_w4: 140,
      t_w5: 160,
      t_w6: 130,
      t_w7: 170,
      t_w8: 180,
    });
    const profile = makeProfile([race1, race2]);

    const stations = getPrioritizedHyresultStationTimes(profile);
    expect(stations).toBeDefined();
    expect(stations!.skiErg).toBe(220); // only race2's value
    expect(stations!.sledPush).toBe(130); // only race1's value
  });

  it('handles races with missing station fields', () => {
    const race = makeRaceResult({
      division: 'HYROX PRO Men',
      t_w1: 200,
      t_w2: 130,
      // t_w3 through t_w8 missing
    });
    delete (race as Record<string, unknown>).t_w3;
    delete (race as Record<string, unknown>).t_w4;
    delete (race as Record<string, unknown>).t_w5;
    delete (race as Record<string, unknown>).t_w6;
    delete (race as Record<string, unknown>).t_w7;
    delete (race as Record<string, unknown>).t_w8;

    const profile = makeProfile([race]);
    const stations = getPrioritizedHyresultStationTimes(profile);
    expect(stations).toBeDefined();
    expect(stations!.skiErg).toBe(200);
    expect(stations!.sledPush).toBe(130);
    expect(stations!.sledPull).toBeUndefined();
    expect(stations!.wallBalls).toBeUndefined();
  });

  it('returns undefined when all station times are zero/missing', () => {
    const race = makeRaceResult({
      division: 'HYROX PRO Men',
      t_w1: 0,
      t_w2: 0,
      t_w3: 0,
      t_w4: 0,
      t_w5: 0,
      t_w6: 0,
      t_w7: 0,
      t_w8: 0,
    });
    const profile = makeProfile([race]);
    expect(getPrioritizedHyresultStationTimes(profile)).toBeUndefined();
  });

  it('handles championship races with proper priority', () => {
    const race = makeRaceResult({
      division: 'HYROX PRO',
      championship: 'World Championships',
      t_w1: 190,
    });
    const profile = makeProfile([race]);
    const stations = getPrioritizedHyresultStationTimes(profile);
    expect(stations).toBeDefined();
    expect(stations!.skiErg).toBe(190);
  });

  it('handles races with unknown division (returns undefined)', () => {
    const race = makeRaceResult({
      division: 'Unknown Division',
      t_w1: 200,
    });
    const profile = makeProfile([race]);
    expect(getPrioritizedHyresultStationTimes(profile)).toBeUndefined();
  });
});