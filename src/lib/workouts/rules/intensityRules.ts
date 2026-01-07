/**
 * Intensity Rules
 * 
 * Centralized configuration for how intensity affects workout parameters.
 * One source of truth for all intensity-driven scaling.
 * 
 * Usage:
 *   import { INTENSITY } from './intensityRules';
 *   const sets = INTENSITY.sets[intensity];
 *   const rest = INTENSITY.rest.primary[intensity];
 */

import { WorkoutIntensity } from '@/types';

/**
 * How intensity affects number of sets
 */
export const INTENSITY_SETS: Record<WorkoutIntensity, number> = {
  easy: 3,
  moderate: 3,
  high: 4,
  max: 5,
};

/**
 * How intensity affects rest periods (in seconds)
 * - primary: Between heavy compound movements
 * - secondary: Between accessory movements
 * - accessory: Between light/finishing movements
 */
export const INTENSITY_REST = {
  primary: {
    easy: 120,      // 2 min
    moderate: 90,   // 90s
    high: 150,      // 2 min 30s
    max: 120,       // 2 min
  } as Record<WorkoutIntensity, number>,
  
  secondary: {
    easy: 90,       // 90s
    moderate: 90,   // 90s
    high: 75,       // 75s
    max: 60,        // 60s
  } as Record<WorkoutIntensity, number>,
  
  accessory: {
    easy: 60,       // 60s
    moderate: 45,   // 45s
    high: 45,       // 45s
    max: 30,        // 30s
  } as Record<WorkoutIntensity, number>,
  
  // For Hyrox functional exercises
  hyrox: {
    easy: 90,       // 90s
    moderate: 90,   // 90s
    high: 75,       // 75s
    max: 60,        // 60s
  } as Record<WorkoutIntensity, number>,
  
  // For sled work (needs more recovery)
  sled: {
    easy: 90,       // 90s
    moderate: 90,   // 90s
    high: 90,       // 90s
    max: 75,        // 75s
  } as Record<WorkoutIntensity, number>,
};

/**
 * Format seconds into human-readable rest string
 */
export function formatRest(seconds: number): string {
  if (seconds >= 120) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return secs > 0 ? `${mins} min ${secs}s` : `${mins} min`;
  }
  return `${seconds}s`;
}

/**
 * Get rest period string for a given intensity and type
 */
export function getRestPeriod(
  intensity: WorkoutIntensity,
  type: 'primary' | 'secondary' | 'accessory' | 'hyrox' | 'sled' = 'primary'
): string {
  return formatRest(INTENSITY_REST[type][intensity]);
}

/**
 * Centralized intensity configuration object
 * Use this for easy access to all intensity-related values
 */
export const INTENSITY = {
  sets: INTENSITY_SETS,
  rest: INTENSITY_REST,
  getRestPeriod,
  formatRest,
};
