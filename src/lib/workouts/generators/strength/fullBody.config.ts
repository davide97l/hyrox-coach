/**
 * Full Body Strength Configuration
 * 
 * Complete full-body workout combining upper and lower body movements.
 * Balanced push/pull/legs composition.
 */

import { WorkoutIntensity } from '@/types';

export const FULL_BODY_CONFIG = {
  description: 'Complete full-body strength development with balanced push, pull, and leg work',
  
  // Number of sets per exercise by intensity
  setsByIntensity: {
    easy: 3,
    moderate: 3,
    high: 4,
    max: 5,
  } as Record<WorkoutIntensity, number>,
  
  // Rest between sets (seconds) for compound movements
  compoundRestByIntensity: {
    easy: 120,
    moderate: 120,
    high: 150,
    max: 180,
  } as Record<WorkoutIntensity, number>,
  
  // Rest between sets (seconds) for accessory movements
  accessoryRestByIntensity: {
    easy: 60,
    moderate: 60,
    high: 75,
    max: 90,
  } as Record<WorkoutIntensity, number>,
  
  // Exercise count
  exerciseCount: 6,
};
