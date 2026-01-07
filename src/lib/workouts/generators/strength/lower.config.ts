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

/**
 * Exercise definition with tier (primary/secondary/accessory)
 * Weight placeholders: {gym} for gym weights, {hyrox} for Hyrox weights
 */
export interface LowerExercise {
  name: string;
  reps?: string;
  duration?: string;
  tier: 'primary' | 'secondary' | 'accessory';
  descriptionTemplate: string;
  weightKey?: string; // Key from GymWeights
  useHyroxWeight?: boolean; // Use Hyrox weights instead
}

export const LOWER_EXERCISE_POOL: LowerExercise[] = [
  {
    name: 'Back Squats',
    reps: '8',
    tier: 'primary',
    weightKey: 'squat',
    descriptionTemplate: '{gym} - Bar on upper back. Sit back and down.',
  },
  {
    name: 'Romanian Deadlifts',
    reps: '10',
    tier: 'primary',
    weightKey: 'romanianDeadlift',
    descriptionTemplate: '{gym} - Hinge at hips, lower bar along legs.',
  },
  {
    name: 'Walking Lunges',
    reps: '12 each leg',
    tier: 'secondary',
    useHyroxWeight: true,
    descriptionTemplate: '{hyrox} - Step forward, drop back knee.',
  },
  {
    name: 'Box Jumps',
    reps: '8',
    tier: 'secondary',
    descriptionTemplate: 'Step down, explode up - Jump onto box with both feet.',
  },
  {
    name: 'Calf Raises',
    reps: '15 each leg',
    tier: 'accessory',
    descriptionTemplate: 'Rise onto toes, pause at top.',
  },
  {
    name: 'Core - Plank',
    duration: '60s',
    tier: 'accessory',
    descriptionTemplate: 'Hold straight line from head to heels.',
  },
];
