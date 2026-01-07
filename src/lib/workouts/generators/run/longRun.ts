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
    mainTime = config.durationByIntensity[intensity];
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
          {
            name: 'Easy jog',
            duration: `${warmupTime} min`,
            intensity: 'recovery',
            pace: getPace('recovery'),
            description: 'Light jog to warm up muscles and raise heart rate.',
          },
          {
            name: 'Dynamic stretches',
            duration: '3 min',
            intensity: 'recovery',
            description: 'Leg swings, high knees, butt kicks - Dynamic movements to prepare legs for running.',
          },
        ],
      },
      {
        name: 'Main Set',
        steps: [
          {
            name: 'Easy start',
            duration: `${startTime} min`,
            intensity: 'easy',
            pace: getPace('easy'),
            description: 'Start conservatively. Save energy for later.',
          },
          {
            name: 'Aerobic cruise',
            duration: `${cruiseTime} min`,
            intensity: 'moderate',
            pace: getPace('aerobic'),
            description: 'Settle into steady aerobic pace.',
          },
          {
            name: 'Progressive finish',
            duration: `${progressionTime} min`,
            intensity: 'hard',
            pace: getPace('tempo'),
            description: 'Optional: pick up pace to finish strong.',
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
            pace: getPace('recovery'),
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
