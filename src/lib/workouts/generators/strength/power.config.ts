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

/**
 * Power exercise pool
 */
export interface PowerExercise {
  name: string;
  reps: string;
  description: string;
}

export const POWER_EXERCISES: PowerExercise[] = [
  {
    name: 'Power Cleans',
    reps: '5',
    description: '{cleanWeight} - Explosive triple extension, catch in quarter squat',
  },
  {
    name: 'Box Jumps',
    reps: '8',
    description: '24-30" box - Explosive jump, soft landing, step down',
  },
  {
    name: 'Medicine Ball Slams',
    reps: '10',
    description: '15-20kg ball - Explosive throw, full body engagement',
  },
  {
    name: 'Broad Jumps',
    reps: '6',
    description: 'Maximum distance, explosive takeoff, soft landing',
  },
  {
    name: 'Kettlebell Swings',
    reps: '12',
    description: '{swingWeight} - Hip hinge power, explosive extension',
  },
  {
    name: 'Push Press',
    reps: '6',
    description: '{pressWeight} - Dip and drive, explosive lockout',
  },
  {
    name: 'Squat Jumps',
    reps: '8',
    description: 'Bodyweight - Full squat depth, maximum height',
  },
];
