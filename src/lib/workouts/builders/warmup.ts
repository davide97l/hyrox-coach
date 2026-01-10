/**
 * Warmup Block Builders
 * 
 * Standard warmup templates for different workout types.
 * These are reusable building blocks - use them across all workout generators.
 */

import { WorkoutBlock, WorkoutStep } from '@/types';
import { TrainingPaces } from '../workoutCommon';
import { buildStep } from '../steps';

/**
 * Standard running warmup
 * Duration: ~13 min
 */
export function runWarmup(paces: TrainingPaces | null): WorkoutBlock {
  return {
    name: 'Warm-up',
    steps: [
      buildStep('easy-jog', {
        durationMinutes: 10,
        pace: paces?.recovery || 'Recovery (very slow)',
      }),
      buildStep('dynamic-stretches', { durationMinutes: 3 }),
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
      buildStep('easy-jog', { durationMinutes: 8, pace: paces?.easy }),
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
      buildStep('easy-jog', {
        durationMinutes: 10,
        pace: paces?.recovery || 'Recovery (very slow)',
      }),
      buildStep('dynamic-stretches', { durationMinutes: 5 }),
      buildStep('strides', {
        sets: 4,
        distanceMeters: 80,
        intensity: 'moderate',
        pace: paces?.tempo || 'Tempo (comfortably hard)',
      }),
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
      buildStep('cardio', { durationMinutes: 5 }),
      buildStep('dynamic-stretching', { durationMinutes: 5 }),
      buildStep('activation', { durationMinutes: 5 }),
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
      buildStep('easy-jog-bike', { durationMinutes: 5 }),
      buildStep('dynamic-mobility', { durationMinutes: 5 }),
      buildStep('dynamic-movement-prep', { durationMinutes: 5 }),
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
      buildStep('easy-jog-bike', { durationMinutes: 5, description: 'Light activity to raise heart rate and warm muscles.' }),
      buildStep('dynamic-mobility', {
        durationMinutes: 5,
        description: 'Hip circles, arm circles, leg swings, torso twists - Move joints through full range of motion.',
      }),
      buildStep('dynamic-movement-prep', {
        durationMinutes: 5,
        description: '10 air squats, 10 lunges, 10 push-ups, 10 burpees (easy) - Light versions of exercises to activate muscles.',
      }),
    ],
  };
}
