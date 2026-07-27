/**
 * Tests for generationParams.ts — Central tuning parameters
 */
import { describe, it, expect } from 'vitest';
import { generationParams } from '@/lib/workouts/generationParams';

describe('generationParams', () => {
  describe('hyroxFitnessThresholds', () => {
    it('has valid threshold values', () => {
      const { eliteMinutes, advancedMinutes, beginnerMinutes } = generationParams.hyroxFitnessThresholds;
      expect(eliteMinutes).toBeGreaterThan(0);
      expect(advancedMinutes).toBeGreaterThan(eliteMinutes);
      expect(beginnerMinutes).toBeGreaterThan(advancedMinutes);
    });
  });

  describe('runningPaceMultipliers', () => {
    it('has decreasing multipliers (slower → faster)', () => {
      const { recovery, easy, aerobic, tempo, threshold, anaerobic } = generationParams.runningPaceMultipliers;
      expect(recovery).toBeGreaterThan(easy);
      expect(easy).toBeGreaterThan(aerobic);
      expect(aerobic).toBeGreaterThan(tempo);
      expect(tempo).toBeGreaterThan(threshold);
      expect(threshold).toBeGreaterThan(anaerobic);
    });
  });

  describe('runningPaceFloors', () => {
    it('has valid floor values', () => {
      const { recovery, easy, aerobic } = generationParams.runningPaceFloors;
      expect(recovery).toBeGreaterThan(0);
      expect(easy).toBeGreaterThan(0);
      expect(aerobic).toBeGreaterThan(0);
      expect(recovery).toBeGreaterThan(easy);
      expect(easy).toBeGreaterThan(aerobic);
    });
  });

  describe('ergPaceMultipliers', () => {
    it('has decreasing multipliers (easy → max)', () => {
      const { easy, hard, max } = generationParams.ergPaceMultipliers;
      expect(easy).toBeGreaterThan(hard);
      expect(hard).toBeGreaterThan(max);
    });
  });

  describe('strengthLevelMultipliers', () => {
    it('has increasing multipliers (beginner → elite)', () => {
      const { beginner, intermediate, advanced, elite } = generationParams.strengthLevelMultipliers;
      expect(beginner).toBeGreaterThan(0);
      expect(intermediate).toBeGreaterThan(beginner);
      expect(advanced).toBeGreaterThan(intermediate);
      expect(elite).toBeGreaterThan(advanced);
    });
  });

  describe('strengthRepMultipliers', () => {
    it('has increasing multipliers (beginner → elite)', () => {
      const { beginner, intermediate, advanced, elite } = generationParams.strengthRepMultipliers;
      expect(beginner).toBeGreaterThan(0);
      expect(intermediate).toBeGreaterThan(beginner);
      expect(advanced).toBeGreaterThan(intermediate);
      expect(elite).toBeGreaterThan(advanced);
    });
  });

  describe('runningFitnessBands', () => {
    it('has at least one band', () => {
      expect(generationParams.runningFitnessBands.length).toBeGreaterThan(0);
    });

    it('bands are sorted by maxBaseSecondsPerKm ascending', () => {
      const bands = generationParams.runningFitnessBands;
      for (let i = 1; i < bands.length; i++) {
        expect(bands[i].maxBaseSecondsPerKm).toBeGreaterThan(bands[i - 1].maxBaseSecondsPerKm);
      }
    });

    it('multipliers are >= 1', () => {
      generationParams.runningFitnessBands.forEach((band) => {
        expect(band.multiplier).toBeGreaterThanOrEqual(1);
      });
    });
  });

  describe('planFitnessMultipliers', () => {
    it('has increasing multipliers', () => {
      const { beginner, intermediate, advanced, elite } = generationParams.planFitnessMultipliers;
      expect(beginner).toBeGreaterThan(0);
      expect(intermediate).toBeGreaterThan(beginner);
      expect(advanced).toBeGreaterThan(intermediate);
      expect(elite).toBeGreaterThan(advanced);
    });
  });

  describe('planBaseDurations', () => {
    it('has entries for 3-7 days', () => {
      [3, 4, 5, 6, 7].forEach((days) => {
        const durations = generationParams.planBaseDurations[days as keyof typeof generationParams.planBaseDurations];
        expect(durations).toBeDefined();
        expect(durations.run).toBeGreaterThan(0);
        expect(durations.strength).toBeGreaterThan(0);
        expect(durations.hyrox).toBeGreaterThan(0);
      });
    });
  });

  describe('runTypeMultipliers', () => {
    it('all multipliers are positive', () => {
      const values = Object.values(generationParams.runTypeMultipliers);
      values.forEach((v) => expect(v).toBeGreaterThan(0));
    });
  });

  describe('planDurationMultipliers', () => {
    it('recovery and taper are less than 1', () => {
      expect(generationParams.planDurationMultipliers.recoveryWeek).toBeLessThan(1);
      expect(generationParams.planDurationMultipliers.taperWeek).toBeLessThan(1);
    });

    it('weekly progression is positive', () => {
      expect(generationParams.planDurationMultipliers.weeklyProgression).toBeGreaterThan(0);
    });
  });

  describe('gymWeightRoundingIncrementKg', () => {
    it('is a positive number', () => {
      expect(generationParams.gymWeightRoundingIncrementKg).toBeGreaterThan(0);
    });
  });

  describe('strengthBaseRepsByStepId', () => {
    it('has entries for common exercises', () => {
      expect(Object.keys(generationParams.strengthBaseRepsByStepId).length).toBeGreaterThan(0);
    });

    it('all rep values are positive', () => {
      const reps = Object.values(generationParams.strengthBaseRepsByStepId);
      reps.forEach((r) => expect(r).toBeGreaterThan(0));
    });
  });
});