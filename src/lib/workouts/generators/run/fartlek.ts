/**
 * Fartlek Run Generator
 * 
 * Creates fartlek (speed play) workouts with varied pace intervals.
 * Uses config for all values - no magic numbers here.
 */

import { WorkoutBlock } from '@/types';
import { WorkoutIntensity } from '@/types';
import { TrainingPaces } from '../../workoutCommon';
import { FARTLEK_RUN_CONFIG } from './fartlek.config';
import { buildStep } from '../../steps';

export interface FartlekResult {
  blocks: WorkoutBlock[];
  description: string;
  paceGuidance: string;
}

/**
 * Options for generating a fartlek workout
 */
interface FartlekOptions {
  /** Override duration instead of using intensity-based config */
  durationOverride?: number;
  /** Scale main set duration based on running fitness */
  durationMultiplier?: number;
}

/**
 * Generate a fartlek workout
 * 
 * @param intensity - Workout intensity level
 * @param paces - Training paces from user PBs (optional)
 * @param options - Additional options like duration override
 */
export function generateFartlek(
  intensity: WorkoutIntensity,
  paces: TrainingPaces | null,
  options?: FartlekOptions
): FartlekResult {
  const config = FARTLEK_RUN_CONFIG;
  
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
  
  // Calculate number of fartlek cycles
  const availableTime = mainTime - config.base.easyIntro;
  const fartlekReps = Math.max(2, Math.floor(availableTime / config.cycleTime));
  
  // Helper to get pace with fallback
  const getPace = (zone: keyof typeof config.fallbackPaces) => 
    paces?.[zone] || config.fallbackPaces[zone];
  
  return {
    description: config.description,
    paceGuidance: 'Mixed paces',
    blocks: [
      {
        name: 'Warm-up',
        steps: [
          buildStep('easy-jog', {
            durationMinutes: warmupTime,
            pace: getPace('easy'),
          }),
          buildStep('dynamic-stretches', { durationMinutes: 3 }),
        ],
      },
      {
        name: 'Main Set',
        steps: [
          buildStep('easy-running', {
            durationMinutes: config.base.easyIntro,
            pace: getPace('easy'),
          }),
          buildStep('interval-rep', {
            name: `Repeat cycle ×${fartlekReps}`,
            sets: fartlekReps,
            intensity: 'moderate',
            circuitSteps: [
              buildStep('hard-surge', {
                durationMinutes: config.cycleStructure.hardSurge,
                pace: getPace('threshold'),
                description: 'Push hard for 1 minute.',
              }),
              buildStep('recovery', {
                durationMinutes: config.cycleStructure.recovery1,
                pace: getPace('recovery'),
                description: 'Slow down and recover.',
              }),
              buildStep('tempo-effort', {
                durationMinutes: config.cycleStructure.tempoEffort,
                pace: getPace('tempo'),
                description: 'Steady tempo pace, controlled effort.',
              }),
              buildStep('recovery', {
                durationMinutes: config.cycleStructure.recovery2,
                pace: getPace('recovery'),
                description: 'Slow down and recover.',
              }),
              buildStep('sprint', {
                durationSeconds: 30,
                pace: getPace('anaerobic'),
                description: 'All-out sprint effort.',
              }),
              buildStep('recovery', {
                durationSeconds: 90,
                pace: getPace('recovery'),
                description: 'Slow down and recover.',
              }),
            ],
          }),
        ],
      },
      {
        name: 'Cool-down',
        steps: [
          buildStep('easy-jog', {
            durationMinutes: cooldownTime,
            pace: getPace('easy'),
            description: 'Gradually slow down to lower heart rate.',
          }),
          buildStep('static-stretching', { durationMinutes: 5 }),
        ],
      },
    ],
  };
}
