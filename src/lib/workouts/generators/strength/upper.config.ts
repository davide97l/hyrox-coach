/**
 * Upper Body Strength Configuration
 * 
 * Human-readable workout definition for upper body training.
 * A non-coder can understand and modify these values safely.
 */

import { WorkoutIntensity } from '@/types';

export const UPPER_STRENGTH_CONFIG = {
  title: 'Upper Body Strength',
  description: 'Push and pull development',
  
  /** Number of sets by intensity */
  setsByIntensity: {
    easy: 3,
    moderate: 3,
    high: 4,
    max: 5,
  } as Record<WorkoutIntensity, number>,
  
  /** Rest between primary exercises (seconds) */
  primaryRestByIntensity: {
    easy: 120,
    moderate: 90,
    high: 150,
    max: 120,
  } as Record<WorkoutIntensity, number>,
  
  /** Rest between secondary exercises (seconds) */
  secondaryRestByIntensity: {
    easy: 90,
    moderate: 90,
    high: 75,
    max: 60,
  } as Record<WorkoutIntensity, number>,
  
  /** Rest between accessory exercises (seconds) */
  accessoryRestByIntensity: {
    easy: 60,
    moderate: 45,
    high: 45,
    max: 30,
  } as Record<WorkoutIntensity, number>,
  
  /** Number of exercises to pick from pool */
  exerciseCount: 5,
};
