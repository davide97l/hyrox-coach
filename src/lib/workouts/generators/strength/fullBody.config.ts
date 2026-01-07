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

/**
 * Full body exercise pool with movement patterns
 */
export interface FullBodyExercise {
  name: string;
  reps: string;
  type: 'compound' | 'accessory';
  description: string;
}

export const FULL_BODY_EXERCISES: FullBodyExercise[] = [
  // Compound lower body
  {
    name: 'Back Squats',
    reps: '8',
    type: 'compound',
    description: '{squatWeight} - Full depth, controlled tempo',
  },
  {
    name: 'Deadlifts',
    reps: '6',
    type: 'compound',
    description: '{deadliftWeight} - Neutral spine, explosive pull',
  },
  // Compound upper body
  {
    name: 'Bench Press',
    reps: '8',
    type: 'compound',
    description: '{benchWeight} - Full range, controlled descent',
  },
  {
    name: 'Pull-ups',
    reps: '8',
    type: 'compound',
    description: 'Full range of motion, controlled tempo',
  },
  // Accessory movements
  {
    name: 'Dumbbell Rows',
    reps: '10 each arm',
    type: 'accessory',
    description: '{rowWeight} - Pull to hip, control the eccentric',
  },
  {
    name: 'Overhead Press',
    reps: '10',
    type: 'accessory',
    description: '{pressWeight} - Strict press, full lockout',
  },
  {
    name: 'Walking Lunges',
    reps: '12 each leg',
    type: 'accessory',
    description: '{lungeWeight} - Full depth, maintain posture',
  },
  {
    name: 'Face Pulls',
    reps: '15',
    type: 'accessory',
    description: 'Pull to face level, squeeze shoulder blades',
  },
];
