/**
 * Hyrox Circuit Configuration
 * 
 * Human-readable workout definition for Hyrox AMRAP circuits.
 * A non-coder can understand and modify these values safely.
 */

import { WorkoutIntensity } from '@/types';

export const HYROX_CIRCUIT_CONFIG = {
  title: 'Hyrox Circuit Training',
  description: 'High-intensity circuit for race conditioning',
  
  /** AMRAP duration by intensity (minutes) */
  durationByIntensity: {
    easy: 25,
    moderate: 35,
    high: 45,
    max: 60,
  } as Record<WorkoutIntensity, number>,
  
  /** Rest between rounds (seconds) */
  restByIntensity: {
    easy: 45,
    moderate: 30,
    high: 20,
    max: 15,
  } as Record<WorkoutIntensity, number>,
};

/**
 * Circuit exercise definition
 * Weight placeholders: {farmersCarry}, {wallBall}, {lunges}, {sledPush}, {sledPull}
 */
export interface CircuitExercise {
  name: string;
  distance?: string;
  reps?: string;
  descriptionTemplate: string;
}

export const CIRCUIT_EXERCISE_POOL: CircuitExercise[] = [
  {
    name: 'Ski Erg',
    distance: '250m',
    descriptionTemplate: 'Pull handles down with straight arms.',
  },
  {
    name: 'Wall Balls',
    reps: '30',
    descriptionTemplate: '{wallBall} - Squat deep, throw ball to target.',
  },
  {
    name: 'Row',
    distance: '250m',
    descriptionTemplate: 'Drive with legs first, then pull with arms.',
  },
  {
    name: 'Burpee Broad Jumps',
    reps: '15',
    descriptionTemplate: 'Drop to floor, chest down. Jump up and forward.',
  },
  {
    name: 'Farmers Carry',
    distance: '100m',
    descriptionTemplate: '{farmersCarry} - Grip heavy weights at sides.',
  },
  {
    name: 'Lunges',
    reps: '30',
    descriptionTemplate: '{lunges} - Hold weight, step and drop knee.',
  },
  {
    name: 'Sled Push',
    distance: '50m',
    descriptionTemplate: '{sledPush} - Drive through legs, keep arms straight.',
  },
  {
    name: 'Sled Pull',
    distance: '50m',
    descriptionTemplate: '{sledPull} - Hand over hand, pull rope toward you.',
  },
];
