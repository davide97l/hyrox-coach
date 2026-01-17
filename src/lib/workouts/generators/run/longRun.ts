/**
 * Long Run Generator
 * 
 * Creates long endurance run workouts with progressive pacing.
 * Uses config for all values - no magic numbers here.
 */

import { WorkoutBlock } from '@/types';
import { WorkoutIntensity } from '@/types';
import { TrainingPaces } from '../../workoutCommon';
import { LONG_RUN_CONFIG } from './longRun.config';
import { buildStep } from '../../steps';

export interface LongRunResult {
  blocks: WorkoutBlock[];
  description: string;
  paceGuidance: string;
}

/**
 * Options for generating a long run
 */
interface LongRunOptions {
  /** Override duration instead of using intensity-based config */
  durationOverride?: number;
  /** Scale main set duration based on running fitness */
  durationMultiplier?: number;
}

export function generateLongRun(
  intensity: WorkoutIntensity,
  paces: TrainingPaces | null,
  options?: LongRunOptions
): LongRunResult {
  const config = LONG_RUN_CONFIG;
  
  // Calculate durations
  let mainTime: number;
  let warmupTime: number;
  let cooldownTime: number;
  
  if (options?.durationOverride) {
    // Use duration override - calculate warmup/cooldown proportionally
    const totalTime = options.durationOverride;
    warmupTime = Math.min(10, Math.round(totalTime * 0.15));
    cooldownTime = Math.min(10, Math.round(totalTime * 0.1));
    mainTime = totalTime - warmupTime - cooldownTime;
  } else {
    // Use config-based duration
    const multiplier = options?.durationMultiplier ?? 1;
    mainTime = Math.round(config.durationByIntensity[intensity] * multiplier);
    warmupTime = config.base.warmup;
    cooldownTime = config.base.cooldown;
  }
  
  // Calculate progressive structure
  const progressionTime = Math.round(mainTime * config.structure.progressiveFinish);
  const cruiseTime = Math.round(mainTime * config.structure.aerobicCruise);
  const startTime = mainTime - cruiseTime - progressionTime;
  
  // Helper to get pace with fallback
  const getPace = (zone: keyof typeof config.fallbackPaces) => 
    paces?.[zone] || config.fallbackPaces[zone];
  
  return {
    description: config.description,
    paceGuidance: getPace('aerobic'),
    blocks: [
      {
        name: 'Warm-up',
        steps: [
          buildStep('easy-jog', {
            durationMinutes: warmupTime,
            pace: getPace('recovery'),
          }),
          buildStep('dynamic-stretches', { durationMinutes: 3 }),
        ],
      },
      {
        name: 'Main Set',
        steps: [
          buildStep('easy-start', {
            durationMinutes: startTime,
            pace: getPace('easy'),
          }),
          buildStep('aerobic-cruise', {
            durationMinutes: cruiseTime,
            pace: getPace('aerobic'),
          }),
          buildStep('progressive-finish', {
            durationMinutes: progressionTime,
            pace: getPace('tempo'),
          }),
        ],
      },
      {
        name: 'Cool-down',
        steps: [
          buildStep('easy-jog', {
            durationMinutes: cooldownTime,
            pace: getPace('recovery'),
            description: 'Gradually slow down to lower heart rate.',
          }),
          buildStep('static-stretching', { durationMinutes: 5 }),
        ],
      },
    ],
  };
}
