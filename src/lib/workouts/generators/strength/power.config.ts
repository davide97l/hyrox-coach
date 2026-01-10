/**
 * Power Development Configuration
 * 
 * Explosive power training with Olympic lifts, jumps, and ballistic movements.
 * Lower rep ranges, longer rest for power output.
 */

import { WorkoutIntensity } from '@/types';

export const POWER_CONFIG = {
  description: 'Explosive power training with Olympic lifts, jumps, and ballistic movements',
  
  // Number of sets per exercise by intensity
  setsByIntensity: {
    easy: 3,
    moderate: 4,
    high: 5,
    max: 6,
  } as Record<WorkoutIntensity, number>,
  
  // Rest between sets (seconds) - longer for power work
  restByIntensity: {
    easy: 120,
    moderate: 150,
    high: 180,
    max: 210,
  } as Record<WorkoutIntensity, number>,
  
  // Exercise count
  exerciseCount: 5,
};
