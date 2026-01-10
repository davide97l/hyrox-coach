/**
 * Cooldown Block Builders
 * 
 * Standard cooldown templates for different workout types.
 * These are reusable building blocks - use them across all workout generators.
 */

import { WorkoutBlock } from '@/types';
import { TrainingPaces } from '../workoutCommon';
import { buildStep } from '../steps';

/**
 * Standard running cooldown
 * Duration: ~15 min
 */
export function runCooldown(paces: TrainingPaces | null): WorkoutBlock {
  return {
    name: 'Cool-down',
    steps: [
      buildStep('easy-jog', {
        durationMinutes: 10,
        pace: paces?.recovery || 'Recovery (very slow)',
        description: 'Gradually slow down to lower heart rate.',
      }),
      buildStep('static-stretching', { durationMinutes: 5 }),
    ],
  };
}

/**
 * Short running cooldown (for shorter workouts)
 * Duration: ~10 min
 */
export function runCooldownShort(paces: TrainingPaces | null): WorkoutBlock {
  return {
    name: 'Cool-down',
    steps: [
      buildStep('easy-jog', {
        durationMinutes: 5,
        pace: paces?.easy,
        description: 'Gradually slow down to lower heart rate.',
      }),
      buildStep('static-stretching', { durationMinutes: 5 }),
    ],
  };
}

/**
 * Standard strength cooldown
 * Duration: ~13 min
 */
export function strengthCooldown(): WorkoutBlock {
  return {
    name: 'Cool-down',
    steps: [
      buildStep('light-cardio', { durationMinutes: 5 }),
      buildStep('static-stretching', { durationMinutes: 8, description: 'Hold each stretch 30-60s.' }),
    ],
  };
}

/**
 * Standard Hyrox/functional cooldown
 * Duration: ~15 min
 */
export function hyroxCooldown(): WorkoutBlock {
  return {
    name: 'Cool-down',
    steps: [
      buildStep('easy-walk', { durationMinutes: 5 }),
      buildStep('foam-rolling', { durationMinutes: 5 }),
      buildStep('static-stretching', { durationMinutes: 5, description: 'Focus on hips and shoulders.' }),
    ],
  };
}

/**
 * Extended cooldown for simulations/races
 * Duration: ~15 min
 */
export function extendedHyroxCooldown(): WorkoutBlock {
  return {
    name: 'Cool-down',
    steps: [
      buildStep('easy-walk-jog', { durationMinutes: 5 }),
      buildStep('foam-rolling', {
        durationMinutes: 5,
        description: 'Quads, hamstrings, calves, back - Roll slowly over muscles. Pause on tender spots.',
      }),
      buildStep('static-stretching', {
        durationMinutes: 5,
        description: 'Focus on hips and shoulders - Hold each stretch. Relax into it, no bouncing.',
      }),
    ],
  };
}
