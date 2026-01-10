/**
 * Hyrox Functional Configuration
 * 
 * Human-readable workout definition for Hyrox functional training.
 * A non-coder can understand and modify these values safely.
 */

import { WorkoutIntensity } from '@/types';
import { StepId } from '../../steps';

export const HYROX_FUNCTIONAL_CONFIG = {
  title: 'Hyrox Functional Strength',
  description: 'Race-specific functional movements',
  
  /** Number of sets by intensity */
  setsByIntensity: {
    easy: 3,
    moderate: 3,
    high: 4,
    max: 5,
  } as Record<WorkoutIntensity, number>,
  
  /** Rest between exercises (seconds) */
  restByIntensity: {
    easy: 90,
    moderate: 90,
    high: 75,
    max: 60,
  } as Record<WorkoutIntensity, number>,
  
  /** Sled exercises need more rest */
  sledRestByIntensity: {
    easy: 90,
    moderate: 90,
    high: 90,
    max: 75,
  } as Record<WorkoutIntensity, number>,
  
  /** Number of exercises to pick from pool */
  exerciseCount: 4,
  
  /** Exercises that should have fewer sets (high-impact) */
  reducedSetStepIds: ['sled-push', 'burpee-broad-jumps'] as StepId[],
};
