/**
 * Tests for durationCalculator.ts — Workout duration estimation
 */
import { describe, it, expect } from 'vitest';
import { estimateWorkoutDuration } from '@/lib/workouts/utils/durationCalculator';
import type { WorkoutBlock } from '@/types';

describe('estimateWorkoutDuration', () => {
  it('returns 0 for empty blocks', () => {
    expect(estimateWorkoutDuration([])).toBe(0);
  });

  it('estimates duration from explicit durations', () => {
    const blocks: WorkoutBlock[] = [
      {
        name: 'Warm-up',
        steps: [
          { name: 'Jogging', duration: '10 min' },
          { name: 'Dynamic Stretches', duration: '5 min' },
        ],
      },
    ];
    const duration = estimateWorkoutDuration(blocks);
    expect(duration).toBeGreaterThan(0);
    expect(duration).toBeLessThanOrEqual(20);
  });

  it('estimates duration from sets × reps', () => {
    const blocks: WorkoutBlock[] = [
      {
        name: 'Main Set',
        steps: [
          { name: 'Squats', sets: 4, reps: '10' },
          { name: 'Bench Press', sets: 3, reps: '8' },
        ],
      },
    ];
    const duration = estimateWorkoutDuration(blocks);
    expect(duration).toBeGreaterThan(0);
  });

  it('estimates duration from distance steps', () => {
    const blocks: WorkoutBlock[] = [
      {
        name: 'Run',
        steps: [
          { name: 'Easy Run', distance: '5km', intensity: 'easy' },
        ],
      },
    ];
    const duration = estimateWorkoutDuration(blocks);
    expect(duration).toBeGreaterThan(0);
  });

  it('estimates duration for AMRAP circuits', () => {
    const blocks: WorkoutBlock[] = [
      {
        name: 'AMRAP 20 min',
        steps: [
          {
            name: 'AMRAP 20 min',
            duration: '20 min',
            circuitSteps: [
              { name: 'Burpees', reps: '10' },
              { name: 'Wall Balls', reps: '15' },
            ],
          },
        ],
      },
    ];
    const duration = estimateWorkoutDuration(blocks);
    expect(duration).toBeGreaterThan(0);
  });

  it('handles mixed workout blocks', () => {
    const blocks: WorkoutBlock[] = [
      {
        name: 'Warm-up',
        steps: [
          { name: 'Jogging', duration: '10 min' },
        ],
      },
      {
        name: 'Main Set',
        steps: [
          { name: 'Ski Erg', duration: '10 min' },
          { name: 'Sled Push', sets: 4, reps: '1' },
        ],
      },
      {
        name: 'Cool-down',
        steps: [
          { name: 'Stretching', duration: '5 min' },
        ],
      },
    ];
    const duration = estimateWorkoutDuration(blocks);
    expect(duration).toBeGreaterThan(15);
    expect(duration).toBeLessThan(60);
  });

  it('returns integer minutes', () => {
    const blocks: WorkoutBlock[] = [
      {
        name: 'Warm-up',
        steps: [
          { name: 'Jogging', duration: '10 min' },
        ],
      },
    ];
    const duration = estimateWorkoutDuration(blocks);
    expect(Number.isInteger(duration)).toBe(true);
  });
});