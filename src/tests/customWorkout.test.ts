/**
 * Tests for generateCustomWorkout.ts — On-demand workout generation
 */
import { describe, it, expect } from 'vitest';
import { generateCustomWorkout } from '@/lib/workouts/generateCustomWorkout';
import type { UserProfile, GeneratedWorkoutType } from '@/types';

// Helper: create a base male profile with running PBs
function createMaleProfile(overrides?: Partial<UserProfile>): UserProfile {
  return {
    gender: 'male',
    runningPBs: { fiveKm: 1200 }, // 20:00 5km
    hyroxOpenPB: 4200, // 70:00
    stationTimes: { skiErg: 240, rowing: 240 },
    availableEquipment: ['med-ball', 'kettlebell', 'ski-erg', 'rowing-machine', 'sled', 'sandbag'],
    ...overrides,
  };
}

function createFemaleProfile(overrides?: Partial<UserProfile>): UserProfile {
  return {
    gender: 'female',
    runningPBs: { fiveKm: 1500 }, // 25:00 5km
    hyroxOpenPB: 4800, // 80:00
    stationTimes: { skiErg: 300, rowing: 300 },
    availableEquipment: ['med-ball', 'kettlebell', 'ski-erg', 'rowing-machine', 'sled', 'sandbag'],
    ...overrides,
  };
}

const ALL_RUN_TYPES: GeneratedWorkoutType[] = [
  'easy-run', 'aerobic-run', 'long-run', 'tempo', 'fartlek', 'intervals',
];

const ALL_HYROX_TYPES: GeneratedWorkoutType[] = [
  'hyrox-functional', 'hyrox-stations', 'hyrox-endurance', 'hyrox-circuit',
];

const ALL_STRENGTH_TYPES: GeneratedWorkoutType[] = [
  'upper-strength', 'lower-strength', 'full-body-strength', 'power-strength',
];

const ALL_TYPES: GeneratedWorkoutType[] = [...ALL_RUN_TYPES, ...ALL_HYROX_TYPES, ...ALL_STRENGTH_TYPES];

const ALL_INTENSITIES = ['easy', 'moderate', 'high', 'max'] as const;

describe('generateCustomWorkout', () => {
  describe('basic structure', () => {
    ALL_TYPES.forEach((type) => {
      it(`generates valid workout for type: ${type}`, () => {
        const profile = createMaleProfile();
        const workout = generateCustomWorkout(
          { type, intensity: 'moderate' },
          profile,
          'open',
          'test-plan-1'
        );

        expect(workout).toBeDefined();
        expect(workout.id).toMatch(/^gen-/);
        expect(workout.type).toBeDefined();
        expect(workout.title).toBeTruthy();
        expect(workout.duration).toBeGreaterThan(0);
        expect(workout.description).toBeTruthy();
        expect(workout.blocks).toBeDefined();
        expect(workout.blocks!.length).toBeGreaterThan(0);
        expect(workout.isGenerated).toBe(true);
        expect(workout.planId).toBe('test-plan-1');
      });
    });
  });

  describe('run workouts', () => {
    ALL_RUN_TYPES.forEach((type) => {
      it(`generates run workout: ${type}`, () => {
        const workout = generateCustomWorkout(
          { type, intensity: 'moderate' },
          createMaleProfile(),
          'open',
          'test-plan'
        );
        expect(workout.type).toBe('run');
        expect(workout.blocks).toBeDefined();
        expect(workout.blocks!.length).toBeGreaterThanOrEqual(1);
      });
    });
  });

  describe('hyrox workouts', () => {
    ALL_HYROX_TYPES.forEach((type) => {
      it(`generates hyrox workout: ${type}`, () => {
        const workout = generateCustomWorkout(
          { type, intensity: 'moderate' },
          createMaleProfile(),
          'open',
          'test-plan'
        );
        expect(workout.type).toBe('hyrox-specific');
        expect(workout.blocks).toBeDefined();
        expect(workout.blocks!.length).toBeGreaterThanOrEqual(1);
      });
    });
  });

  describe('strength workouts', () => {
    ALL_STRENGTH_TYPES.forEach((type) => {
      it(`generates strength workout: ${type}`, () => {
        const workout = generateCustomWorkout(
          { type, intensity: 'moderate' },
          createMaleProfile(),
          'open',
          'test-plan'
        );
        expect(workout.type).toBe('strength');
        expect(workout.blocks).toBeDefined();
        expect(workout.blocks!.length).toBeGreaterThanOrEqual(1);
      });
    });
  });

  describe('intensity mapping', () => {
    it('maps "easy" to "low" intensity', () => {
      const workout = generateCustomWorkout(
        { type: 'easy-run', intensity: 'easy' },
        createMaleProfile(),
        'open',
        'test-plan'
      );
      expect(workout.intensity).toBe('low');
    });

    it('maps "moderate" to "moderate"', () => {
      const workout = generateCustomWorkout(
        { type: 'easy-run', intensity: 'moderate' },
        createMaleProfile(),
        'open',
        'test-plan'
      );
      expect(workout.intensity).toBe('moderate');
    });

    it('maps "high" to "high"', () => {
      const workout = generateCustomWorkout(
        { type: 'easy-run', intensity: 'high' },
        createMaleProfile(),
        'open',
        'test-plan'
      );
      expect(workout.intensity).toBe('high');
    });

    it('maps "max" to "max"', () => {
      const workout = generateCustomWorkout(
        { type: 'easy-run', intensity: 'max' },
        createMaleProfile(),
        'open',
        'test-plan'
      );
      expect(workout.intensity).toBe('max');
    });
  });

  describe('profile handling', () => {
    it('works with minimal profile (no PBs, no station times)', () => {
      const profile: UserProfile = { gender: 'male' };
      const workout = generateCustomWorkout(
        { type: 'easy-run', intensity: 'easy' },
        profile,
        'open',
        'test-plan'
      );
      expect(workout).toBeDefined();
      expect(workout.type).toBe('run');
    });

    it('works with female profile', () => {
      const workout = generateCustomWorkout(
        { type: 'hyrox-functional', intensity: 'moderate' },
        createFemaleProfile(),
        'open',
        'test-plan'
      );
      expect(workout).toBeDefined();
      expect(workout.type).toBe('hyrox-specific');
    });

    it('works with pro category', () => {
      const profile = createMaleProfile({ hyroxProPB: 3600 }); // 60:00 Pro
      const workout = generateCustomWorkout(
        { type: 'hyrox-stations', intensity: 'high' },
        profile,
        'pro',
        'test-plan'
      );
      expect(workout).toBeDefined();
      expect(workout.type).toBe('hyrox-specific');
    });

    it('works with partial equipment', () => {
      const profile = createMaleProfile({
        availableEquipment: ['med-ball', 'ski-erg'],
      });
      const workout = generateCustomWorkout(
        { type: 'hyrox-circuit', intensity: 'moderate' },
        profile,
        'open',
        'test-plan'
      );
      expect(workout).toBeDefined();
      expect(workout.type).toBe('hyrox-specific');
    });
  });

  describe('all intensities for all types', () => {
    ALL_TYPES.forEach((type) => {
      ALL_INTENSITIES.forEach((intensity) => {
        it(`generates ${type} at ${intensity} intensity`, () => {
          const workout = generateCustomWorkout(
            { type, intensity },
            createMaleProfile(),
            'open',
            'test-plan'
          );
          expect(workout).toBeDefined();
          expect(workout.duration).toBeGreaterThan(0);
          expect(workout.blocks).toBeDefined();
          expect(workout.blocks!.length).toBeGreaterThan(0);
        });
      });
    });
  });

  describe('workout block structure', () => {
    it('each block has a name and steps', () => {
      const workout = generateCustomWorkout(
        { type: 'hyrox-functional', intensity: 'moderate' },
        createMaleProfile(),
        'open',
        'test-plan'
      );
      workout.blocks!.forEach((block) => {
        expect(block.name).toBeTruthy();
        expect(block.steps).toBeDefined();
        expect(block.steps.length).toBeGreaterThan(0);
      });
    });

    it('each step has a name', () => {
      const workout = generateCustomWorkout(
        { type: 'upper-strength', intensity: 'moderate' },
        createMaleProfile(),
        'open',
        'test-plan'
      );
      workout.blocks!.forEach((block) => {
        block.steps.forEach((step) => {
          expect(step.name).toBeTruthy();
        });
      });
    });
  });

  describe('unique IDs', () => {
    it('generates unique IDs for different workouts', () => {
      const w1 = generateCustomWorkout(
        { type: 'easy-run', intensity: 'easy' },
        createMaleProfile(),
        'open',
        'test-plan'
      );
      const w2 = generateCustomWorkout(
        { type: 'easy-run', intensity: 'easy' },
        createMaleProfile(),
        'open',
        'test-plan'
      );
      expect(w1.id).not.toBe(w2.id);
    });
  });
});