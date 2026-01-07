/**
 * Warmup Block Builders
 * 
 * Standard warmup templates for different workout types.
 * These are reusable building blocks - use them across all workout generators.
 */

import { WorkoutBlock, WorkoutStep } from '@/types';
import { TrainingPaces } from '../workoutCommon';

/**
 * Standard running warmup
 * Duration: ~13 min
 */
export function runWarmup(paces: TrainingPaces | null): WorkoutBlock {
  return {
    name: 'Warm-up',
    steps: [
      {
        name: 'Easy jog',
        duration: '10 min',
        pace: paces?.recovery || 'Recovery (very slow)',
        intensity: 'recovery',
        description: 'Light jog to warm up muscles and raise heart rate.',
      },
      {
        name: 'Dynamic stretches',
        duration: '3 min',
        intensity: 'recovery',
        description: 'Leg swings, high knees, butt kicks - Dynamic movements to prepare legs for running.',
      },
    ],
  };
}

/**
 * Short running warmup (for shorter workouts)
 * Duration: ~8 min
 */
export function runWarmupShort(paces: TrainingPaces | null): WorkoutBlock {
  return {
    name: 'Warm-up',
    steps: [
      {
        name: 'Easy jog',
        duration: '8 min',
        pace: paces?.easy,
        intensity: 'recovery',
        description: 'Light jog to warm up muscles and raise heart rate.',
      },
    ],
  };
}

/**
 * Interval-specific warmup with strides
 * Duration: ~18 min (includes strides)
 */
export function intervalWarmup(paces: TrainingPaces | null): WorkoutBlock {
  return {
    name: 'Warm-up',
    steps: [
      {
        name: 'Easy jog',
        duration: '10 min',
        intensity: 'recovery',
        pace: paces?.recovery || 'Recovery (very slow)',
        description: 'Light jog to warm up muscles and raise heart rate.',
      },
      {
        name: 'Dynamic stretches',
        duration: '5 min',
        intensity: 'recovery',
        description: 'Leg swings, high knees, butt kicks.',
      },
      {
        name: 'Strides',
        sets: 4,
        distance: '80m',
        intensity: 'moderate',
        pace: paces?.tempo || 'Tempo (comfortably hard)',
        description: 'Gradual accelerations to prepare for speed work.',
      },
    ],
  };
}

/**
 * Standard strength warmup
 * Duration: ~15 min
 */
export function strengthWarmup(): WorkoutBlock {
  return {
    name: 'Warm-up',
    steps: [
      {
        name: 'Cardio',
        duration: '5 min',
        intensity: 'recovery',
        description: 'Row, bike, or jump rope.',
      },
      {
        name: 'Dynamic stretching',
        duration: '5 min',
        intensity: 'recovery',
        description: 'Target muscles for session.',
      },
      {
        name: 'Activation',
        duration: '5 min',
        intensity: 'easy',
        description: 'Light sets of main movements.',
      },
    ],
  };
}

/**
 * Standard Hyrox/functional warmup
 * Duration: ~15 min
 */
export function hyroxWarmup(): WorkoutBlock {
  return {
    name: 'Warm-up',
    steps: [
      {
        name: 'Easy jog / bike',
        duration: '5 min',
        intensity: 'recovery',
        description: 'Light activity to raise heart rate.',
      },
      {
        name: 'Dynamic mobility',
        duration: '5 min',
        intensity: 'recovery',
        description: 'Hip circles, arm circles, leg swings.',
      },
      {
        name: 'Movement prep',
        duration: '5 min',
        intensity: 'easy',
        description: '10 air squats, 10 lunges, 10 push-ups.',
      },
    ],
  };
}

/**
 * Extended warmup for simulations/races
 * Duration: ~15 min
 */
export function extendedHyroxWarmup(): WorkoutBlock {
  return {
    name: 'Warm-up',
    steps: [
      {
        name: 'Easy jog / bike',
        duration: '5 min',
        intensity: 'recovery',
        description: 'Light activity to raise heart rate and warm muscles.',
      },
      {
        name: 'Dynamic mobility',
        duration: '5 min',
        intensity: 'recovery',
        description: 'Hip circles, arm circles, leg swings, torso twists - Move joints through full range of motion.',
      },
      {
        name: 'Movement prep',
        duration: '5 min',
        intensity: 'easy',
        description: '10 air squats, 10 lunges, 10 push-ups, 10 burpees (easy) - Light versions of exercises to activate muscles.',
      },
    ],
  };
}
