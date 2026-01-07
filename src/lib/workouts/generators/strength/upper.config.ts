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

/**
 * Exercise definition with tier (primary/secondary/accessory)
 * Weight placeholder: {weight}
 */
export interface StrengthExercise {
  name: string;
  reps: string;
  tier: 'primary' | 'secondary' | 'accessory';
  descriptionTemplate: string;
  weightKey?: string; // Key from GymWeights (e.g., 'benchPress')
}

export const UPPER_EXERCISE_POOL: StrengthExercise[] = [
  {
    name: 'Pull-ups',
    reps: '10',
    tier: 'primary',
    descriptionTemplate: 'Full range of motion - Hang from bar, pull chest to bar.',
  },
  {
    name: 'Dumbbell Bench Press',
    reps: '12',
    tier: 'primary',
    weightKey: 'benchPress',
    descriptionTemplate: '{weight} - Lie flat, press weights up.',
  },
  {
    name: 'Bent Over Rows',
    reps: '10 each arm',
    tier: 'secondary',
    weightKey: 'bentOverRow',
    descriptionTemplate: '{weight} - Hinge at hips, pull weight to hip.',
  },
  {
    name: 'Overhead Press',
    reps: '12',
    tier: 'secondary',
    weightKey: 'overheadPress',
    descriptionTemplate: '{weight} - Press weight overhead. Lock arms at top.',
  },
  {
    name: 'Face Pulls',
    reps: '15',
    tier: 'accessory',
    descriptionTemplate: 'Shoulder health - Pull rope to face, elbows high.',
  },
  {
    name: 'Tricep Dips',
    reps: '15',
    tier: 'accessory',
    descriptionTemplate: 'Lower body by bending elbows. Push back up.',
  },
];
