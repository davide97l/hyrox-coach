/**
 * Cooldown Block Builders
 * 
 * Standard cooldown templates for different workout types.
 * These are reusable building blocks - use them across all workout generators.
 */

import { WorkoutBlock } from '@/types';
import { TrainingPaces } from '../workoutCommon';

/**
 * Standard running cooldown
 * Duration: ~15 min
 */
export function runCooldown(paces: TrainingPaces | null): WorkoutBlock {
  return {
    name: 'Cool-down',
    steps: [
      {
        name: 'Easy jog',
        duration: '10 min',
        intensity: 'recovery',
        pace: paces?.recovery || 'Recovery (very slow)',
        description: 'Gradually slow down to lower heart rate.',
      },
      {
        name: 'Static stretching',
        duration: '5 min',
        intensity: 'recovery',
        description: 'Hold each stretch 30s - Hold each stretch. Relax into it, no bouncing.',
      },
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
      {
        name: 'Easy jog',
        duration: '5 min',
        intensity: 'recovery',
        pace: paces?.easy,
        description: 'Gradually slow down to lower heart rate.',
      },
      {
        name: 'Static stretching',
        duration: '5 min',
        intensity: 'recovery',
        description: 'Hold each stretch 30s - Hold each stretch. Relax into it, no bouncing.',
      },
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
      {
        name: 'Light cardio',
        duration: '5 min',
        intensity: 'recovery',
        description: 'Gradually lower heart rate.',
      },
      {
        name: 'Static stretching',
        duration: '8 min',
        intensity: 'recovery',
        description: 'Hold each stretch 30-60s.',
      },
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
      {
        name: 'Easy walk',
        duration: '5 min',
        intensity: 'recovery',
        description: 'Gradually lower heart rate.',
      },
      {
        name: 'Foam rolling',
        duration: '5 min',
        intensity: 'recovery',
        description: 'Quads, hamstrings, calves, back.',
      },
      {
        name: 'Static stretching',
        duration: '5 min',
        intensity: 'recovery',
        description: 'Focus on hips and shoulders.',
      },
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
      {
        name: 'Easy walk/jog',
        duration: '5 min',
        intensity: 'recovery',
        description: 'Gradually lower heart rate with easy movement.',
      },
      {
        name: 'Foam rolling',
        duration: '5 min',
        intensity: 'recovery',
        description: 'Quads, hamstrings, calves, back - Roll slowly over muscles. Pause on tender spots.',
      },
      {
        name: 'Static stretching',
        duration: '5 min',
        intensity: 'recovery',
        description: 'Focus on hips and shoulders - Hold each stretch. Relax into it, no bouncing.',
      },
    ],
  };
}
