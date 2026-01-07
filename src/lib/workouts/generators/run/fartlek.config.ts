/**
 * Fartlek Run Configuration
 * 
 * Human-readable workout definition.
 * A non-coder can understand and modify these values safely.
 */

import { WorkoutIntensity } from '@/types';

export const FARTLEK_RUN_CONFIG = {
  title: 'Fartlek Run',
  description: 'Speed play with varied pace',
  
  /** Main set duration by intensity (minutes) - excludes warmup/cooldown */
  durationByIntensity: {
    easy: 20,
    moderate: 30,
    high: 40,
    max: 50,
  } as Record<WorkoutIntensity, number>,
  
  base: {
    warmup: 10,   // minutes
    cooldown: 8,  // minutes
    easyIntro: 3, // minutes of easy running before fartlek cycles
  },
  
  /** Each fartlek cycle structure (minutes) */
  cycleStructure: {
    hardSurge: 1,
    recovery1: 2,
    tempoEffort: 3,
    recovery2: 2,
    sprint: 0.5, // 30 seconds
    recovery3: 1.5,
  },
  
  /** Total cycle time in minutes */
  cycleTime: 10,
  
  /** Fallback pace labels when no PBs available */
  fallbackPaces: {
    easy: 'Easy (conversational)',
    recovery: 'Recovery (very slow)',
    tempo: 'Tempo (comfortably hard)',
    threshold: 'Threshold (hard)',
    anaerobic: 'Sprint (all-out)',
  },
};
