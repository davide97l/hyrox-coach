/**
 * Aerobic Run Configuration
 * 
 * Human-readable workout definition.
 * A non-coder can understand and modify these values safely.
 */

import { WorkoutIntensity } from '@/types';

export const AEROBIC_RUN_CONFIG = {
  title: 'Aerobic Base Run',
  description: 'Building aerobic engine',
  
  /** Main set duration by intensity (minutes) */
  durationByIntensity: {
    easy: 25,
    moderate: 40,
    high: 55,
    max: 70,
  } as Record<WorkoutIntensity, number>,
  
  base: {
    warmup: 10,   // minutes
    cooldown: 8,  // minutes
  },
  
  /** Fallback pace labels when no PBs available */
  fallbackPaces: {
    easy: 'Easy (conversational)',
    aerobic: 'Aerobic (controlled breathing)',
    recovery: 'Recovery (very slow)',
  },
};
