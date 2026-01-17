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
import { buildStep } from '../../steps';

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
  /** Scale main set duration based on running fitness */
  durationMultiplier?: number;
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
    const multiplier = options?.durationMultiplier ?? 1;
    tempoTime = Math.round(config.durationByIntensity[intensity] * multiplier);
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
          buildStep('build-to-tempo', {
            durationMinutes: easyTime,
            pace: getPace('aerobic'),
          }),
          buildStep('tempo-effort', {
            durationMinutes: tempoTime,
            pace: getPace('tempo'),
          }),
          buildStep('easy-finish', {
            durationMinutes: easyTime,
            pace: getPace('easy'),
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
          buildStep('static-stretching', { durationMinutes: 5, description: 'Hold each stretch 30s.' }),
        ],
      },
    ],
  };
}
