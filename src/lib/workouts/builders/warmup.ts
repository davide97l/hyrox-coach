/**
 * Warmup Block Builders
 * 
 * Standard warmup templates for different workout types.
 * These are reusable building blocks - use them across all workout generators.
 */

import { WorkoutBlock } from '@/types';
import { buildStep } from '../steps';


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
