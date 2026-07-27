/**
 * Tests for generatePlan.ts — Multi-week training plan generation
 */
import { describe, it, expect } from 'vitest';
import { generateTrainingPlan } from '@/lib/plans/generatePlan';
import type { UserProfile, TrainingPlanConfig } from '@/types';

function createProfile(overrides?: Partial<UserProfile>): UserProfile {
  return {
    gender: 'male',
    runningPBs: { fiveKm: 1200 }, // 20:00 5km
    hyroxOpenPB: 4200, // 70:00
    stationTimes: { skiErg: 240, rowing: 240 },
    availableEquipment: ['med-ball', 'kettlebell', 'ski-erg', 'rowing-machine', 'sled', 'sandbag'],
    ...overrides,
  };
}

describe('generateTrainingPlan', () => {
  describe('basic generation', () => {
    it('generates a plan with 3 days/week', () => {
      const config: TrainingPlanConfig = {
        category: 'open',
        weeklyAvailability: 3,
        weeksUntilRace: 8,
      };
      const plan = generateTrainingPlan(createProfile(), config);
      expect(plan).toBeDefined();
      expect(plan.length).toBeGreaterThan(0);
      expect(plan.length).toBeLessThanOrEqual(8);
    });

    it('generates a plan with 4 days/week', () => {
      const config: TrainingPlanConfig = {
        category: 'open',
        weeklyAvailability: 4,
        weeksUntilRace: 8,
      };
      const plan = generateTrainingPlan(createProfile(), config);
      expect(plan).toBeDefined();
      expect(plan.length).toBeGreaterThan(0);
    });

    it('generates a plan with 5 days/week', () => {
      const config: TrainingPlanConfig = {
        category: 'open',
        weeklyAvailability: 5,
        weeksUntilRace: 8,
      };
      const plan = generateTrainingPlan(createProfile(), config);
      expect(plan).toBeDefined();
      expect(plan.length).toBeGreaterThan(0);
    });

    it('generates a plan with 6 days/week', () => {
      const config: TrainingPlanConfig = {
        category: 'open',
        weeklyAvailability: 6,
        weeksUntilRace: 8,
      };
      const plan = generateTrainingPlan(createProfile(), config);
      expect(plan).toBeDefined();
      expect(plan.length).toBeGreaterThan(0);
    });

    it('generates a plan with 7 days/week', () => {
      const config: TrainingPlanConfig = {
        category: 'open',
        weeklyAvailability: 7,
        weeksUntilRace: 8,
      };
      const plan = generateTrainingPlan(createProfile(), config);
      expect(plan).toBeDefined();
      expect(plan.length).toBeGreaterThan(0);
    });
  });

  describe('week structure', () => {
    it('each week has weekNumber, focus, workouts, totalVolume', () => {
      const config: TrainingPlanConfig = {
        category: 'open',
        weeklyAvailability: 4,
        weeksUntilRace: 6,
      };
      const plan = generateTrainingPlan(createProfile(), config);

      plan.forEach((week) => {
        expect(week.weekNumber).toBeGreaterThan(0);
        expect(week.focus).toBeTruthy();
        expect(week.workouts).toBeDefined();
        expect(week.workouts.length).toBeGreaterThanOrEqual(1);
        expect(week.totalVolume).toBeGreaterThanOrEqual(0);
      });
    });

    it('workouts have required fields', () => {
      const config: TrainingPlanConfig = {
        category: 'open',
        weeklyAvailability: 4,
        weeksUntilRace: 4,
      };
      const plan = generateTrainingPlan(createProfile(), config);

      plan.forEach((week) => {
        week.workouts.forEach((workout) => {
          if (workout.type !== 'rest') {
            expect(workout.id).toBeTruthy();
            expect(workout.day).toBeTruthy();
            expect(workout.title).toBeTruthy();
            expect(workout.duration).toBeGreaterThanOrEqual(0);
          }
          expect(workout.intensity).toBeDefined();
          expect(['low', 'moderate', 'high', 'max']).toContain(workout.intensity);
        });
      });
    });
  });

  describe('periodization', () => {
    it('includes recovery weeks (every 4th week)', () => {
      const config: TrainingPlanConfig = {
        category: 'open',
        weeklyAvailability: 4,
        weeksUntilRace: 8,
      };
      const plan = generateTrainingPlan(createProfile(), config);

      // Week 4 should be a recovery week
      if (plan.length >= 4) {
        const week4 = plan[3]; // 0-indexed
        expect(week4.notes).toBeDefined();
        // Recovery weeks typically have "Recovery" or "recovery" in notes
        const notes = week4.notes?.toLowerCase() || '';
        const focus = week4.focus?.toLowerCase() || '';
        expect(notes + focus).toMatch(/recovery|deload|active/i);
      }
    });

    it('generates taper week before race', () => {
      const config: TrainingPlanConfig = {
        category: 'open',
        weeklyAvailability: 4,
        weeksUntilRace: 4,
      };
      const plan = generateTrainingPlan(createProfile(), config);
      // Last week should be taper
      if (plan.length > 0) {
        const lastWeek = plan[plan.length - 1];
        const notes = lastWeek.notes?.toLowerCase() || '';
        const focus = lastWeek.focus?.toLowerCase() || '';
        expect(notes + focus).toMatch(/taper|race|rest|peak/i);
      }
    });
  });

  describe('category support', () => {
    it('generates open plan', () => {
      const config: TrainingPlanConfig = {
        category: 'open',
        weeklyAvailability: 4,
        weeksUntilRace: 6,
      };
      const plan = generateTrainingPlan(createProfile(), config);
      expect(plan).toBeDefined();
      expect(plan.length).toBeGreaterThan(0);
    });

    it('generates pro plan', () => {
      const config: TrainingPlanConfig = {
        category: 'pro',
        weeklyAvailability: 4,
        weeksUntilRace: 6,
      };
      const profile = createProfile({ hyroxProPB: 3600 });
      const plan = generateTrainingPlan(profile, config);
      expect(plan).toBeDefined();
      expect(plan.length).toBeGreaterThan(0);
    });
  });

  describe('plan length', () => {
    it('respects weeksUntilRace', () => {
      const config: TrainingPlanConfig = {
        category: 'open',
        weeklyAvailability: 4,
        weeksUntilRace: 3,
      };
      const plan = generateTrainingPlan(createProfile(), config);
      expect(plan.length).toBeLessThanOrEqual(3);
    });

    it('caps at 16 weeks max', () => {
      const config: TrainingPlanConfig = {
        category: 'open',
        weeklyAvailability: 4,
        weeksUntilRace: 20,
      };
      const plan = generateTrainingPlan(createProfile(), config);
      expect(plan.length).toBeLessThanOrEqual(16);
    });
  });

  describe('minimal profile', () => {
    it('generates plan with minimal profile (no PBs)', () => {
      const config: TrainingPlanConfig = {
        category: 'open',
        weeklyAvailability: 4,
        weeksUntilRace: 4,
      };
      const profile: UserProfile = { gender: 'male' };
      const plan = generateTrainingPlan(profile, config);
      expect(plan).toBeDefined();
      expect(plan.length).toBeGreaterThan(0);
    });

    it('generates plan for female athlete', () => {
      const config: TrainingPlanConfig = {
        category: 'open',
        weeklyAvailability: 4,
        weeksUntilRace: 4,
      };
      const profile: UserProfile = { gender: 'female' };
      const plan = generateTrainingPlan(profile, config);
      expect(plan).toBeDefined();
      expect(plan.length).toBeGreaterThan(0);
    });
  });

  describe('double days', () => {
    it('generates plan with double days enabled', () => {
      const config: TrainingPlanConfig = {
        category: 'open',
        weeklyAvailability: 5,
        weeksUntilRace: 6,
        enableDoubleDays: true,
      };
      const plan = generateTrainingPlan(createProfile(), config);
      expect(plan).toBeDefined();
      expect(plan.length).toBeGreaterThan(0);
    });
  });
});