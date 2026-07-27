/**
 * Tests for fitness level calculation
 */
import { describe, it, expect } from 'vitest';
import { getFitnessLevel, getHyroxPB } from '@/lib/plans/config/fitnessLevels';

describe('getFitnessLevel', () => {
  it('returns intermediate when no PB provided', () => {
    expect(getFitnessLevel(undefined)).toBe('intermediate');
  });

  it('returns elite for very fast PB', () => {
    // Elite threshold is < 65 min (3900s)
    expect(getFitnessLevel(3300)).toBe('elite'); // 55:00
  });

  it('returns advanced for fast PB', () => {
    // Advanced threshold is < 75 min (4500s)
    expect(getFitnessLevel(4200)).toBe('advanced'); // 70:00
  });

  it('returns intermediate for moderate PB', () => {
    // Intermediate: between 75 and 90 min
    expect(getFitnessLevel(4800)).toBe('intermediate'); // 80:00
  });

  it('returns beginner for slow PB', () => {
    // Beginner threshold is > 90 min (5400s)
    expect(getFitnessLevel(6000)).toBe('beginner'); // 100:00
  });
});

describe('getHyroxPB', () => {
  it('returns open PB for open category', () => {
    expect(getHyroxPB('open', 4200, 3600)).toBe(4200);
  });

  it('returns pro PB for pro category', () => {
    expect(getHyroxPB('pro', 4200, 3600)).toBe(3600);
  });

  it('returns undefined when PB is undefined', () => {
    expect(getHyroxPB('open', undefined, undefined)).toBeUndefined();
  });
});