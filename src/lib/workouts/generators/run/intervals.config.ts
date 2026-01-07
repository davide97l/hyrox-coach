/**
 * Intervals Configuration
 * 
 * Human-readable workout definition for interval training.
 * A non-coder can understand and modify these values safely.
 */

import { WorkoutIntensity } from '@/types';

/**
 * Interval variation definition
 */
export interface IntervalVariation {
  name: string;
  distance: string;
  /** Reps by intensity level */
  repsByIntensity: Record<WorkoutIntensity, number>;
  /** Rest format (uses {time} placeholder) */
  restFormat: string;
  /** Rest time in seconds by intensity */
  restByIntensity: Record<WorkoutIntensity, number>;
}

export const INTERVALS_CONFIG = {
  title: 'Track Intervals',
  description: 'VO2max development',
  
  /** Available interval variations (randomly selected) */
  variations: [
    {
      name: '400m repeats',
      distance: '400m',
      repsByIntensity: { easy: 4, moderate: 6, high: 8, max: 10 },
      restFormat: '{time} jog recovery',
      restByIntensity: { easy: 90, moderate: 90, high: 75, max: 60 },
    },
    {
      name: '800m repeats',
      distance: '800m',
      repsByIntensity: { easy: 3, moderate: 4, high: 5, max: 6 },
      restFormat: '{time} jog recovery',
      restByIntensity: { easy: 120, moderate: 120, high: 105, max: 90 },
    },
    {
      name: '200m sprints',
      distance: '200m',
      repsByIntensity: { easy: 6, moderate: 8, high: 10, max: 12 },
      restFormat: '{time} walk',
      restByIntensity: { easy: 60, moderate: 60, high: 50, max: 45 },
    },
  ] as IntervalVariation[],
  
  /** Fallback pace labels when no PBs available */
  fallbackPaces: {
    recovery: 'Recovery (very slow)',
    tempo: 'Tempo (comfortably hard)',
    anaerobic: 'Anaerobic (max effort)',
  },
};
