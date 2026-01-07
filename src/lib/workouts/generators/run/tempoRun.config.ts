/**
 * Tempo Run Configuration
 * 
 * Human-readable workout definition.
 * A non-coder can understand and modify these values safely.
 */

import { WorkoutIntensity } from '@/types';

export const TEMPO_RUN_CONFIG = {
  title: 'Tempo Run',
  description: 'Lactate threshold training',
  
  /** Tempo block duration by intensity (minutes) */
  durationByIntensity: {
    easy: 30,
    moderate: 45,
    high: 60,
    max: 80,
  } as Record<WorkoutIntensity, number>,
  
  base: {
    warmup: 10,      // minutes
    cooldown: 10,    // minutes
    easyBuffer: 5,   // minutes of easy running before/after tempo
  },
  
  /** Fallback pace labels when no PBs available */
  fallbackPaces: {
    recovery: 'Recovery (very slow)',
    easy: 'Easy (conversational)',
    aerobic: 'Aerobic (slightly breathless)',
    tempo: 'Tempo (comfortably hard)',
  },
};
