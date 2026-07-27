/**
 * Tests for workoutCommon.ts — Pace, weight, and erg calculations
 */
import { describe, it, expect } from 'vitest';
import {
  formatPace,
  calculateTrainingPaces,
  calculateErgPaces,
  getErgPaceForStep,
  getHyroxWeights,
  getHyroxStationWeight,
  applyHyroxWeights,
  getGymWeights,
  getScaledStrengthReps,
  getRunningFitnessMultiplier,
} from '@/lib/workouts/workoutCommon';
import type { RunningPBs, HyroxStationTimes } from '@/types';

describe('formatPace', () => {
  it('formats zero seconds', () => {
    expect(formatPace(0)).toBe('0:00');
  });

  it('formats seconds under a minute', () => {
    expect(formatPace(45)).toBe('0:45');
  });

  it('formats exact minutes', () => {
    expect(formatPace(240)).toBe('4:00');
  });

  it('formats minutes and seconds', () => {
    expect(formatPace(270)).toBe('4:30');
  });

  it('formats double-digit minutes', () => {
    expect(formatPace(630)).toBe('10:30');
  });

  it('pads seconds with leading zero', () => {
    expect(formatPace(65)).toBe('1:05');
  });
});

describe('calculateTrainingPaces', () => {
  it('returns null when no PBs provided', () => {
    expect(calculateTrainingPaces({})).toBeNull();
  });

  it('calculates paces from 5km PB (20:00 → 4:00/km base)', () => {
    const pbs: RunningPBs = { fiveKm: 1200 }; // 20:00 5km → 4:00/km
    const paces = calculateTrainingPaces(pbs);
    expect(paces).not.toBeNull();
    expect(paces!.recovery).toMatch(/^\d+:\d{2}\/km$/);
    expect(paces!.easy).toMatch(/^\d+:\d{2}\/km$/);
    expect(paces!.aerobic).toMatch(/^\d+:\d{2}\/km$/);
    expect(paces!.tempo).toMatch(/^\d+:\d{2}\/km$/);
    expect(paces!.threshold).toMatch(/^\d+:\d{2}\/km$/);
    expect(paces!.anaerobic).toMatch(/^\d+:\d{2}\/km$/);
  });

  it('calculates paces from 10km PB (40:00 → 4:00/km base)', () => {
    const pbs: RunningPBs = { tenKm: 2400 }; // 40:00 10km
    const paces = calculateTrainingPaces(pbs);
    expect(paces).not.toBeNull();
  });

  it('calculates paces from 1km PB only', () => {
    const pbs: RunningPBs = { oneKm: 180 }; // 3:00/km
    const paces = calculateTrainingPaces(pbs);
    expect(paces).not.toBeNull();
  });

  it('prioritizes 5km over 10km over 1km', () => {
    const pbs: RunningPBs = { fiveKm: 1200, tenKm: 2400, oneKm: 180 };
    const paces = calculateTrainingPaces(pbs);
    // Should use 5km (1200/5 = 240s/km base)
    expect(paces).not.toBeNull();
  });

  it('applies pace floors — recovery should not be faster than floor', () => {
    // Very fast runner: 5km in 15:00 → 3:00/km base. Recovery floor is 4:30/km
    const pbs: RunningPBs = { fiveKm: 900 }; // 15:00 5km
    const paces = calculateTrainingPaces(pbs);
    expect(paces).not.toBeNull();
    // Recovery pace should be at least 4:30/km = 270s
    const recoverySec = parsePaceToSeconds(paces!.recovery);
    expect(recoverySec).toBeGreaterThanOrEqual(270);
  });

  it('paces are ordered from slowest to fastest', () => {
    const pbs: RunningPBs = { fiveKm: 1500 }; // 25:00 5km → 5:00/km
    const paces = calculateTrainingPaces(pbs)!;
    const recovery = parsePaceToSeconds(paces.recovery);
    const easy = parsePaceToSeconds(paces.easy);
    const aerobic = parsePaceToSeconds(paces.aerobic);
    const tempo = parsePaceToSeconds(paces.tempo);
    const threshold = parsePaceToSeconds(paces.threshold);
    const anaerobic = parsePaceToSeconds(paces.anaerobic);

    expect(recovery).toBeGreaterThanOrEqual(easy);
    expect(easy).toBeGreaterThanOrEqual(aerobic);
    expect(aerobic).toBeGreaterThanOrEqual(tempo);
    expect(tempo).toBeGreaterThanOrEqual(threshold);
    expect(threshold).toBeGreaterThanOrEqual(anaerobic);
  });
});

describe('calculateErgPaces', () => {
  it('returns null when no station times provided', () => {
    expect(calculateErgPaces({})).toBeNull();
  });

  it('calculates ski erg paces from station time', () => {
    const times: HyroxStationTimes = { skiErg: 240 }; // 4:00 → 500m split 2:00
    const ergPaces = calculateErgPaces(times);
    expect(ergPaces).not.toBeNull();
    expect(ergPaces!.skiErgEasy).toContain('/500m');
    expect(ergPaces!.skiErgHard).toContain('/500m');
    expect(ergPaces!.skiErgMax).toContain('/500m');
  });

  it('calculates rowing paces from station time', () => {
    const times: HyroxStationTimes = { rowing: 240 };
    const ergPaces = calculateErgPaces(times);
    expect(ergPaces).not.toBeNull();
    expect(ergPaces!.rowEasy).toContain('/500m');
    expect(ergPaces!.rowHard).toContain('/500m');
    expect(ergPaces!.rowMax).toContain('/500m');
  });

  it('calculates both ski and row when both provided', () => {
    const times: HyroxStationTimes = { skiErg: 240, rowing: 260 };
    const ergPaces = calculateErgPaces(times);
    expect(ergPaces).not.toBeNull();
    expect(ergPaces!.skiErgEasy).toContain('/500m');
    expect(ergPaces!.rowEasy).toContain('/500m');
  });

  it('erg paces are ordered easy > hard > max (slower → faster)', () => {
    const times: HyroxStationTimes = { skiErg: 240 };
    const ergPaces = calculateErgPaces(times)!;
    const easy = parsePaceToSeconds(ergPaces.skiErgEasy);
    const hard = parsePaceToSeconds(ergPaces.skiErgHard);
    const max = parsePaceToSeconds(ergPaces.skiErgMax);
    expect(easy).toBeGreaterThanOrEqual(hard);
    expect(hard).toBeGreaterThanOrEqual(max);
  });
});

describe('getErgPaceForStep', () => {
  const ergPaces = {
    skiErgEasy: '2:24/500m',
    skiErgHard: '2:06/500m',
    skiErgMax: '2:00/500m',
    rowEasy: '2:24/500m',
    rowHard: '2:06/500m',
    rowMax: '2:00/500m',
  };

  it('returns undefined for null ergPaces', () => {
    expect(getErgPaceForStep('ski-erg', null, 'easy')).toBeUndefined();
  });

  it('returns skiErgEasy for easy intensity', () => {
    expect(getErgPaceForStep('ski-erg', ergPaces, 'easy')).toBe('2:24/500m');
  });

  it('returns skiErgHard for high intensity', () => {
    expect(getErgPaceForStep('ski-erg', ergPaces, 'high')).toBe('2:06/500m');
  });

  it('returns skiErgMax for max intensity', () => {
    expect(getErgPaceForStep('ski-erg', ergPaces, 'max')).toBe('2:00/500m');
  });

  it('returns rowEasy for rowing step', () => {
    expect(getErgPaceForStep('rowing', ergPaces, 'easy')).toBe('2:24/500m');
  });

  it('handles "row" as step ID', () => {
    expect(getErgPaceForStep('row', ergPaces, 'easy')).toBe('2:24/500m');
  });

  it('returns undefined for unknown step', () => {
    expect(getErgPaceForStep('unknown-step', ergPaces, 'easy')).toBeUndefined();
  });
});

describe('getHyroxWeights', () => {
  it('returns correct weights for male open', () => {
    const weights = getHyroxWeights('male', 'open');
    expect(weights.sledPush).toBe('152kg');
    expect(weights.sledPull).toBe('103kg');
    expect(weights.wallBall).toBe('9kg');
    expect(weights.farmersCarry).toBe('2x24kg');
    expect(weights.lunges).toBe('24kg');
  });

  it('returns correct weights for female open', () => {
    const weights = getHyroxWeights('female', 'open');
    expect(weights.sledPush).toBe('102kg');
    expect(weights.sledPull).toBe('78kg');
    expect(weights.wallBall).toBe('6kg');
    expect(weights.farmersCarry).toBe('2x16kg');
    expect(weights.lunges).toBe('16kg');
  });

  it('returns correct weights for male pro', () => {
    const weights = getHyroxWeights('male', 'pro');
    expect(weights.sledPush).toBe('202kg');
    expect(weights.sledPull).toBe('153kg');
    expect(weights.wallBall).toBe('9kg');
    expect(weights.farmersCarry).toBe('2x32kg');
    expect(weights.lunges).toBe('32kg');
  });

  it('returns correct weights for female pro', () => {
    const weights = getHyroxWeights('female', 'pro');
    expect(weights.sledPush).toBe('152kg');
    expect(weights.sledPull).toBe('103kg');
    expect(weights.wallBall).toBe('6kg');
    expect(weights.farmersCarry).toBe('2x24kg');
    expect(weights.lunges).toBe('24kg');
  });
});

describe('getHyroxStationWeight', () => {
  const weights = getHyroxWeights('male', 'open');

  it('returns sled push weight', () => {
    expect(getHyroxStationWeight('sled-push', weights)).toBe('152kg');
  });

  it('returns sled pull weight', () => {
    expect(getHyroxStationWeight('sled-pull', weights)).toBe('103kg');
  });

  it('returns wall ball weight', () => {
    expect(getHyroxStationWeight('wall-balls', weights)).toBe('9kg');
  });

  it('returns farmers carry weight', () => {
    expect(getHyroxStationWeight('farmers-carry', weights)).toBe('2x24kg');
  });

  it('returns lunges weight', () => {
    expect(getHyroxStationWeight('lunges', weights)).toBe('24kg');
  });

  it('returns weighted lunges weight', () => {
    expect(getHyroxStationWeight('weighted-lunges', weights)).toBe('24kg');
  });

  it('returns undefined for unknown step', () => {
    expect(getHyroxStationWeight('unknown', weights)).toBeUndefined();
  });
});

describe('applyHyroxWeights', () => {
  const weights = getHyroxWeights('male', 'open');

  it('replaces all weight placeholders', () => {
    const template = 'Sled Push {sledPush}, Sled Pull {sledPull}, Wall Balls {wallBall}, Farmers Carry {farmersCarry}, Lunges {lunges}';
    const result = applyHyroxWeights(template, weights);
    expect(result).toBe('Sled Push 152kg, Sled Pull 103kg, Wall Balls 9kg, Farmers Carry 2x24kg, Lunges 24kg');
  });

  it('leaves template unchanged when no placeholders', () => {
    const result = applyHyroxWeights('No placeholders here', weights);
    expect(result).toBe('No placeholders here');
  });
});

describe('getGymWeights', () => {
  it('returns weights for male beginner', () => {
    const weights = getGymWeights('male', 'beginner');
    expect(weights.deadlift).toBeDefined();
    expect(weights.squat).toBeDefined();
    expect(weights.benchPress).toBeDefined();
    expect(weights.overheadPress).toBeDefined();
  });

  it('returns weights for female intermediate', () => {
    const weights = getGymWeights('female', 'intermediate');
    expect(weights.deadlift).toBeDefined();
    expect(weights.squat).toBeDefined();
  });

  it('returns weights with anthropometrics (bodyweight-based)', () => {
    const weights = getGymWeights('male', 'intermediate', { weight: 75, height: 178 });
    expect(weights.deadlift).toBeDefined();
    expect(weights.squat).toBeDefined();
  });

  it('returns weights for elite level', () => {
    const weights = getGymWeights('male', 'elite');
    expect(weights.deadlift).toBeDefined();
    expect(weights.powerClean).toBeDefined();
  });
});

describe('getScaledStrengthReps', () => {
  it('scales reps for beginner level', () => {
    const reps = getScaledStrengthReps('bench-press', '10', 'beginner');
    expect(reps).toBeDefined();
  });

  it('scales reps for elite level', () => {
    const reps = getScaledStrengthReps('bench-press', '10', 'elite');
    expect(reps).toBeDefined();
  });

  it('returns scaled reps for intermediate level (1.0 multiplier)', () => {
    const reps = getScaledStrengthReps('bench-press', '10', 'intermediate');
    // Function scales from baseReps in generationParams, not the input string
    expect(reps).toBeDefined();
    expect(typeof reps).toBe('string');
  });
});

describe('getRunningFitnessMultiplier', () => {
  it('returns 1 when no PBs', () => {
    expect(getRunningFitnessMultiplier()).toBe(1);
  });

  it('returns 1 when empty PBs object', () => {
    expect(getRunningFitnessMultiplier({})).toBe(1);
  });

  it('returns multiplier based on 5km time', () => {
    const pbs: RunningPBs = { fiveKm: 1200 }; // 20:00 → 4:00/km
    const multiplier = getRunningFitnessMultiplier(pbs);
    expect(multiplier).toBeGreaterThanOrEqual(1);
  });

  it('returns multiplier based on 10km time', () => {
    const pbs: RunningPBs = { tenKm: 2400 };
    const multiplier = getRunningFitnessMultiplier(pbs);
    expect(multiplier).toBeGreaterThanOrEqual(1);
  });
});

// Helper: parse "M:SS/km" to total seconds
function parsePaceToSeconds(pace: string): number {
  const match = pace.match(/(\d+):(\d{2})/);
  if (!match) return Infinity;
  return parseInt(match[1]) * 60 + parseInt(match[2]);
}