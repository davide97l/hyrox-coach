/**
 * Easy Run Generator
 * 
 * Creates recovery/easy run workouts.
 * Uses config for all values - no magic numbers here.
 */

import { WorkoutBlock } from '@/types';
import { WorkoutIntensity } from '@/types';
import { TrainingPaces } from '../../workoutCommon';
import { getRandomElement } from '../../utils/random';
import { EASY_RUN_CONFIG } from './easyRun.config';
import { buildStep } from '../../steps';

export interface EasyRunResult {
  blocks: WorkoutBlock[];
  description: string;
  paceGuidance: string;
}

/**
 * Options for generating an easy run
 */
interface EasyRunOptions {
  /** Override duration instead of using intensity-based config */
  durationOverride?: number;
  /** Scale main set duration based on running fitness */
  durationMultiplier?: number;
}

export function generateEasyRun(
  intensity: WorkoutIntensity,
  paces: TrainingPaces | null,
  options?: EasyRunOptions
): EasyRunResult {
  const config = EASY_RUN_CONFIG;
  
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
  
  // Pick a random variation for variety
  const variation = getRandomElement(config.descriptions);
  const selectedPace = paces?.[variation.paceZone] || config.fallbackPaces[variation.paceZone];
  
  return {
    description: variation.desc,
    paceGuidance: selectedPace,
    blocks: [
      {
        name: 'Warm-up',
        steps: [
          buildStep('easy-jog', {
            durationMinutes: warmupTime,
            pace: paces?.easy,
          }),
        ],
      },
      {
        name: 'Main Set',
        steps: [
          buildStep('steady-easy-run', {
            durationMinutes: mainTime,
            pace: selectedPace,
          }),
        ],
      },
      {
        name: 'Cool-down',
        steps: [
          buildStep('easy-jog', {
            durationMinutes: cooldownTime,
            pace: paces?.easy,
            description: 'Gradually slow down to lower heart rate.',
          }),
          buildStep('static-stretching', { durationMinutes: 5 }),
        ],
      },
    ],
  };
}
