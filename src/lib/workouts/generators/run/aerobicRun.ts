/**
 * Aerobic Run Generator
 * 
 * Creates aerobic base run workouts.
 * Uses config for all values - no magic numbers here.
 */

import { WorkoutBlock } from '@/types';
import { WorkoutIntensity } from '@/types';
import { TrainingPaces } from '../../workoutCommon';
import { AEROBIC_RUN_CONFIG } from './aerobicRun.config';

export interface AerobicRunResult {
  blocks: WorkoutBlock[];
  description: string;
  paceGuidance: string;
}

/**
 * Options for generating an aerobic run
 */
interface AerobicRunOptions {
  /** Override duration instead of using intensity-based config */
  durationOverride?: number;
}

/**
 * Generate an aerobic run workout
 * 
 * @param intensity - Workout intensity level
 * @param paces - Training paces from user PBs (optional)
 * @param options - Additional options like duration override
 */
export function generateAerobicRun(
  intensity: WorkoutIntensity,
  paces: TrainingPaces | null,
  options?: AerobicRunOptions
): AerobicRunResult {
  const config = AEROBIC_RUN_CONFIG;
  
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
            pace: getPace('easy'),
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
            name: 'Aerobic pace run',
            duration: `${mainTime} min`,
            pace: getPace('aerobic'),
            intensity: 'moderate',
            description: 'Controlled breathing. Slightly faster than easy.',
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
            pace: getPace('easy'),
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
