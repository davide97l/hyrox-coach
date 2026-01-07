/**
 * Intervals Generator
 * 
 * Creates interval/VO2max workouts with various formats.
 * Uses config for all values - no magic numbers here.
 */

import { WorkoutBlock, WorkoutStep } from '@/types';
import { WorkoutIntensity } from '@/types';
import { TrainingPaces } from '../../workoutCommon';
import { getRandomElement } from '../../utils/random';
import { INTERVALS_CONFIG, IntervalVariation } from './intervals.config';

export interface IntervalsResult {
  blocks: WorkoutBlock[];
  description: string;
  paceGuidance: string;
}

/**
 * Options for generating intervals
 */
interface IntervalsOptions {
  /** Override fitness level for rep count scaling */
  fitnessLevel?: string;
}

/**
 * Format rest time into readable string
 */
function formatRestTime(seconds: number): string {
  if (seconds >= 120) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return secs > 0 ? `${mins} min ${secs}s` : `${mins} min`;
  }
  return `${seconds}s`;
}

/**
 * Format rest duration for display in step duration
 */
function formatDuration(seconds: number): string {
  if (seconds >= 60) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (secs > 0) {
      return `${mins} min ${secs} sec`;
    }
    return `${mins} min`;
  }
  return `${seconds} sec`;
}

export function generateIntervals(
  intensity: WorkoutIntensity,
  paces: TrainingPaces | null,
  options?: IntervalsOptions
): IntervalsResult {
  const config = INTERVALS_CONFIG;
  
  // Pick a random interval variation
  const variation = getRandomElement(config.variations);
  
  // Determine reps based on fitness level if provided, otherwise use intensity
  let reps: number;
  if (options?.fitnessLevel) {
    reps = options.fitnessLevel === 'beginner' ? 4 
         : options.fitnessLevel === 'intermediate' ? 6 
         : 8;
  } else {
    reps = variation.repsByIntensity[intensity];
  }
  
  const restSeconds = variation.restByIntensity[intensity];
  const restFormatted = formatRestTime(restSeconds);
  const restLabel = variation.restFormat.replace('{time}', restFormatted);
  
  // Helper to get pace with fallback
  const getPace = (zone: keyof typeof config.fallbackPaces) => 
    paces?.[zone] || config.fallbackPaces[zone];
  
  // Build individual interval steps (no grouped sets)
  const intervalSteps: WorkoutStep[] = [];
  for (let i = 0; i < reps; i++) {
    // Work interval
    intervalSteps.push({
      name: `${variation.name} ${i + 1}/${reps}`,
      distance: variation.distance,
      intensity: 'max' as const,
      pace: getPace('anaerobic'),
      description: 'Fast but controlled. Focus on form.',
    });
    
    // Recovery (except after last rep)
    if (i < reps - 1) {
      intervalSteps.push({
        name: 'Recovery',
        duration: formatDuration(restSeconds),
        intensity: 'recovery' as const,
        pace: getPace('recovery'),
        description: 'Easy jog to recover before next set.',
      });
    }
  }
  
  return {
    description: config.description,
    paceGuidance: getPace('anaerobic'),
    blocks: [
      {
        name: 'Warm-up',
        steps: [
          {
            name: 'Easy jog',
            duration: '10 min',
            intensity: 'recovery',
            pace: getPace('recovery'),
            description: 'Light jog to warm up muscles and raise heart rate.',
          },
          {
            name: 'Dynamic stretches',
            duration: '5 min',
            intensity: 'recovery',
            description: 'Leg swings, high knees, butt kicks.',
          },
          {
            name: 'Strides',
            sets: 4,
            distance: '80m',
            intensity: 'moderate',
            pace: getPace('tempo'),
            description: 'Gradual accelerations to prepare for speed work.',
          },
        ],
      },
      {
        name: 'Main Set',
        steps: intervalSteps,
      },
      {
        name: 'Cool-down',
        steps: [
          {
            name: 'Easy jog',
            duration: '10 min',
            intensity: 'recovery',
            pace: getPace('recovery'),
            description: 'Gradually slow down to lower heart rate.',
          },
          {
            name: 'Static stretching',
            duration: '5 min',
            intensity: 'recovery',
            description: 'Hold each stretch 30s.',
          },
        ],
      },
    ],
  };
}
