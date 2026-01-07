/**
 * Easy Run Generator
 * 
 * Creates recovery/easy run workouts.
 * Uses config for all values - no magic numbers here.
 */

import { WorkoutBlock, WorkoutStep } from '@/types';
import { WorkoutIntensity } from '@/types';
import { TrainingPaces } from '../../workoutCommon';
import { getRandomElement } from '../../utils/random';
import { EASY_RUN_CONFIG } from './easyRun.config';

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
    mainTime = config.durationByIntensity[intensity];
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
          {
            name: 'Easy jog',
            duration: `${warmupTime} min`,
            intensity: 'recovery',
            pace: paces?.easy,
            description: 'Light jog to warm up muscles and raise heart rate.',
          },
        ],
      },
      {
        name: 'Main Set',
        steps: [
          {
            name: 'Steady easy run',
            duration: `${mainTime} min`,
            pace: selectedPace,
            intensity: 'easy',
            description: 'Keep heart rate in Zone 2. Conversational pace.',
          },
        ],
      },
      {
        name: 'Cool-down',
        steps: [
          {
            name: 'Easy jog',
            duration: `${cooldownTime} min`,
            intensity: 'recovery',
            pace: paces?.easy,
            description: 'Gradually slow down to lower heart rate.',
          },
          {
            name: 'Static stretching',
            duration: '5 min',
            intensity: 'recovery',
            description: 'Hold each stretch 30s - Hold each stretch. Relax into it, no bouncing.',
          },
        ],
      },
    ],
  };
}
