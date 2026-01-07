/**
 * Tempo Run Generator
 * 
 * Creates tempo/lactate threshold run workouts.
 * Uses config for all values - no magic numbers here.
 */

import { WorkoutBlock } from '@/types';
import { WorkoutIntensity } from '@/types';
import { TrainingPaces } from '../../workoutCommon';
import { TEMPO_RUN_CONFIG } from './tempoRun.config';

export interface TempoRunResult {
  blocks: WorkoutBlock[];
  description: string;
  paceGuidance: string;
}

/**
 * Options for generating a tempo run
 */
interface TempoRunOptions {
  /** Override duration instead of using intensity-based config */
  durationOverride?: number;
}

export function generateTempoRun(
  intensity: WorkoutIntensity,
  paces: TrainingPaces | null,
  options?: TempoRunOptions
): TempoRunResult {
  const config = TEMPO_RUN_CONFIG;
  
  // Calculate durations
  let tempoTime: number;
  let warmupTime: number;
  let cooldownTime: number;
  let easyTime: number;
  
  if (options?.durationOverride) {
    // Use duration override - calculate structure proportionally
    const totalTime = options.durationOverride;
    warmupTime = Math.min(10, Math.round(totalTime * 0.15));
    cooldownTime = Math.min(10, Math.round(totalTime * 0.1));
    const mainTime = totalTime - warmupTime - cooldownTime;
    tempoTime = Math.round(mainTime * 0.7);
    easyTime = Math.round((mainTime - tempoTime) / 2);
  } else {
    // Use config-based duration
    tempoTime = config.durationByIntensity[intensity];
    warmupTime = config.base.warmup;
    cooldownTime = config.base.cooldown;
    easyTime = config.base.easyBuffer;
  }
  
  // Helper to get pace with fallback
  const getPace = (zone: keyof typeof config.fallbackPaces) => 
    paces?.[zone] || config.fallbackPaces[zone];
  
  return {
    description: config.description,
    paceGuidance: getPace('tempo'),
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
            description: 'Leg swings, high knees, butt kicks.',
          },
        ],
      },
      {
        name: 'Main Set',
        steps: [
          {
            name: 'Build to tempo',
            duration: `${easyTime} min`,
            intensity: 'moderate',
            pace: getPace('aerobic'),
            description: 'Gradually increase pace to tempo effort.',
          },
          {
            name: 'Tempo effort',
            duration: `${tempoTime} min`,
            intensity: 'hard',
            pace: getPace('tempo'),
            description: 'Comfortably hard. Sustainable but challenging.',
          },
          {
            name: 'Easy finish',
            duration: `${easyTime} min`,
            intensity: 'easy',
            pace: getPace('easy'),
            description: 'Slow down and recover while moving.',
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
            description: 'Hold each stretch 30s.',
          },
        ],
      },
    ],
  };
}
