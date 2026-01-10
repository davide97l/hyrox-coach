/**
 * Lower Body Strength Configuration
 * 
 * Human-readable workout definition for lower body training.
 * A non-coder can understand and modify these values safely.
 */

import { WorkoutIntensity } from '@/types';

export const LOWER_STRENGTH_CONFIG = {
  title: 'Lower Body Power',
  description: 'Leg strength and explosiveness',
  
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
    moderate: 120,
    high: 180,
    max: 150,
  } as Record<WorkoutIntensity, number>,
  
  /** Rest between secondary exercises (seconds) */
  secondaryRestByIntensity: {
    easy: 90,
    moderate: 90,
    high: 90,
    max: 75,
  } as Record<WorkoutIntensity, number>,
  
  /** Rest between accessory exercises (seconds) */
  accessoryRestByIntensity: {
    easy: 60,
    moderate: 60,
    high: 60,
    max: 45,
  } as Record<WorkoutIntensity, number>,
  
  /** Number of exercises to pick from pool */
  exerciseCount: 5,
};
