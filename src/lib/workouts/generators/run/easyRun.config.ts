/**
 * Easy Run Configuration
 * 
 * Human-readable workout definition.
 * A non-coder can understand and modify these values safely.
 */

import { WorkoutIntensity } from '@/types';

export const EASY_RUN_CONFIG = {
  title: 'Easy Recovery Run',
  
  descriptions: [
    { desc: 'Zone 2 aerobic maintenance', paceZone: 'easy' as const },
    { desc: 'Recovery run to maintain fitness', paceZone: 'recovery' as const },
    { desc: 'Light aerobic session', paceZone: 'easy' as const },
  ],
  
  /** Main set duration by intensity (minutes) */
  durationByIntensity: {
    easy: 20,
    moderate: 40,
    high: 65,
    max: 90,
  } as Record<WorkoutIntensity, number>,
  
  base: {
    warmup: 8,   // minutes
    cooldown: 5, // minutes
  },
  
  /** Fallback pace labels when no PBs available */
  fallbackPaces: {
    easy: 'Easy (conversational)',
    recovery: 'Recovery (very slow)',
  },
};
