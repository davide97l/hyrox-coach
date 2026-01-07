/**
 * Long Run Configuration
 * 
 * Human-readable workout definition.
 * A non-coder can understand and modify these values safely.
 */

import { WorkoutIntensity } from '@/types';

export const LONG_RUN_CONFIG = {
  title: 'Long Run',
  description: 'Aerobic endurance builder',
  
  /** Main set duration by intensity (minutes) */
  durationByIntensity: {
    easy: 60,
    moderate: 90,
    high: 120,
    max: 150,
  } as Record<WorkoutIntensity, number>,
  
  base: {
    warmup: 10,   // minutes
    cooldown: 10, // minutes
  },
  
  /** How the main set is split (percentages) */
  structure: {
    easyStart: 0.3,      // 30% easy start
    aerobicCruise: 0.5,  // 50% aerobic cruise
    progressiveFinish: 0.2, // 20% progressive finish
  },
  
  /** Fallback pace labels when no PBs available */
  fallbackPaces: {
    recovery: 'Recovery (very slow)',
    easy: 'Easy (conversational)',
    aerobic: 'Aerobic (slightly breathless)',
    tempo: 'Tempo (comfortably hard)',
  },
};
