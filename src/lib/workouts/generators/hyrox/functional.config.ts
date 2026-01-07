/**
 * Hyrox Functional Configuration
 * 
 * Human-readable workout definition for Hyrox functional training.
 * A non-coder can understand and modify these values safely.
 */

import { WorkoutIntensity } from '@/types';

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
  reducedSetExercises: ['Sled Push', 'Burpee Broad Jumps'],
};

/**
 * Exercise pool definition
 * Each exercise has a name, distance OR reps, and a description template
 * Weight placeholders: {farmersCarry}, {wallBall}, {lunges}, {sledPush}
 */
export interface HyroxExercise {
  name: string;
  distance?: string;
  reps?: string;
  descriptionTemplate: string;
}

export const HYROX_EXERCISE_POOL: HyroxExercise[] = [
  {
    name: 'Farmers Carry',
    distance: '150m',
    descriptionTemplate: '{farmersCarry} - Grip heavy weights at sides. Walk tall, shoulders back.',
  },
  {
    name: 'Wall Balls',
    reps: '30',
    descriptionTemplate: '{wallBall} - Squat deep, throw ball to target. Catch and repeat fluidly.',
  },
  {
    name: 'Weighted Lunges',
    distance: '50m',
    descriptionTemplate: '{lunges} - Hold weight, step and drop knee. Alternate legs forward.',
  },
  {
    name: 'Sled Push',
    distance: '40m',
    descriptionTemplate: '{sledPush} - Drive through legs, keep arms straight. Stay low, push hard.',
  },
  {
    name: 'Burpee Broad Jumps',
    reps: '20',
    descriptionTemplate: 'Maintain rhythm - Drop to floor, chest down. Jump up and forward, repeat.',
  },
];
