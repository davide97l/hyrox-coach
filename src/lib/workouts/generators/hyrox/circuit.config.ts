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
