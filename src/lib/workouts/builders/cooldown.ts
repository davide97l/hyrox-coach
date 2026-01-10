/**
 * Cooldown Block Builders
 * 
 * Standard cooldown templates for different workout types.
 * These are reusable building blocks - use them across all workout generators.
 */

import { WorkoutBlock } from '@/types';
import { buildStep } from '../steps';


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
