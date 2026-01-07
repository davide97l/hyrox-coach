/**
 * Duration Rules
 * 
 * Configuration for how intensity affects workout duration.
 * All values are in MINUTES.
 * 
 * Usage:
 *   import { RUN_DURATION, AMRAP_DURATION } from './durationRules';
 *   const mainTime = RUN_DURATION.easyRun[intensity];
 */

import { WorkoutIntensity } from '@/types';

/**
 * Running workout durations by intensity (main set time in minutes)
 */
export const RUN_DURATION = {
  easyRun: {
    easy: 20,
    moderate: 40,
    high: 65,
    max: 90,
  } as Record<WorkoutIntensity, number>,
  
  longRun: {
    easy: 60,
    moderate: 90,
    high: 120,
    max: 150,
  } as Record<WorkoutIntensity, number>,
  
  tempo: {
    easy: 30,
    moderate: 45,
    high: 60,
    max: 80,
  } as Record<WorkoutIntensity, number>,
};

/**
 * Interval workout reps by intensity
 */
export const INTERVAL_REPS = {
  '400m': {
    easy: 4,
    moderate: 6,
    high: 8,
    max: 10,
  } as Record<WorkoutIntensity, number>,
  
  '800m': {
    easy: 3,
    moderate: 4,
    high: 5,
    max: 6,
  } as Record<WorkoutIntensity, number>,
  
  '200m': {
    easy: 6,
    moderate: 8,
    high: 10,
    max: 12,
  } as Record<WorkoutIntensity, number>,
};

/**
 * Interval rest periods by intensity (in seconds)
 */
export const INTERVAL_REST = {
  '400m': {
    easy: 90,
    moderate: 90,
    high: 75,
    max: 60,
  } as Record<WorkoutIntensity, number>,
  
  '800m': {
    easy: 120,
    moderate: 120,
    high: 105,
    max: 90,
  } as Record<WorkoutIntensity, number>,
  
  '200m': {
    easy: 60,
    moderate: 60,
    high: 50,
    max: 45,
  } as Record<WorkoutIntensity, number>,
};

/**
 * AMRAP circuit duration (in minutes)
 */
export const AMRAP_DURATION: Record<WorkoutIntensity, number> = {
  easy: 25,
  moderate: 35,
  high: 45,
  max: 60,
};

/**
 * Rest between AMRAP rounds (in seconds)
 */
export const AMRAP_REST: Record<WorkoutIntensity, number> = {
  easy: 45,
  moderate: 30,
  high: 20,
  max: 15,
};

/**
 * Standard warmup/cooldown durations (in minutes)
 */
export const WARMUP_DURATION = {
  run: { jog: 10, stretches: 3 },
  runShort: { jog: 8 },
  strength: { cardio: 5, stretches: 5, activation: 5 },
  hyrox: { cardio: 5, mobility: 5, prep: 5 },
};

export const COOLDOWN_DURATION = {
  run: { jog: 10, stretch: 5 },
  runShort: { jog: 5, stretch: 5 },
  strength: { cardio: 5, stretch: 8 },
  hyrox: { walk: 5, foam: 5, stretch: 5 },
};
