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
import { formatDurationFromSeconds, formatRestTimeFromSeconds } from '@/lib/formatters';
import { buildStep } from '../../steps';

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

// Formatting helpers moved to shared formatters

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
  const restFormatted = formatRestTimeFromSeconds(restSeconds);
  const restLabel = variation.restFormat.replace('{time}', restFormatted);
  
  // Helper to get pace with fallback
  const getPace = (zone: keyof typeof config.fallbackPaces) => 
    paces?.[zone] || config.fallbackPaces[zone];
  
  // Build individual interval steps (no grouped sets)
  const intervalSteps: WorkoutStep[] = [];
  for (let i = 0; i < reps; i++) {
    // Work interval
    intervalSteps.push(
      buildStep('interval-rep', {
        name: `${variation.name} ${i + 1}/${reps}`,
        distanceLabel: variation.distance,
        intensity: 'max',
        pace: getPace('anaerobic'),
        description: 'Fast but controlled. Focus on form.',
      })
    );
    
    // Recovery (except after last rep)
    if (i < reps - 1) {
      intervalSteps.push(
        buildStep('recovery', {
          durationLabel: formatDurationFromSeconds(restSeconds),
          pace: getPace('recovery'),
          description: 'Easy jog to recover before next set.',
        })
      );
    }
  }
  
  return {
    description: config.description,
    paceGuidance: getPace('anaerobic'),
    blocks: [
      {
        name: 'Warm-up',
        steps: [
          buildStep('easy-jog', {
            durationMinutes: 10,
            pace: getPace('recovery'),
          }),
          buildStep('dynamic-stretches', { durationMinutes: 5 }),
          buildStep('strides', {
            sets: 4,
            distanceMeters: 80,
            intensity: 'moderate',
            pace: getPace('tempo'),
          }),
        ],
      },
      {
        name: 'Main Set',
        steps: intervalSteps,
      },
      {
        name: 'Cool-down',
        steps: [
          buildStep('easy-jog', {
            durationMinutes: 10,
            pace: getPace('recovery'),
            description: 'Gradually slow down to lower heart rate.',
          }),
          buildStep('static-stretching', { durationMinutes: 5, description: 'Hold each stretch 30s.' }),
        ],
      },
    ],
  };
}
