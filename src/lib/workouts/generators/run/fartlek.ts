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
    mainTime = config.durationByIntensity[intensity];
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
            name: 'Easy running',
            duration: `${config.base.easyIntro} min`,
            pace: getPace('easy'),
            intensity: 'easy',
            description: 'Easy warmup jog to settle into the run.',
          },
          {
            name: `Repeat cycle ×${fartlekReps}`,
            sets: fartlekReps,
            intensity: 'moderate',
            circuitSteps: [
              { 
                name: 'Hard surge', 
                duration: `${config.cycleStructure.hardSurge} min`, 
                pace: getPace('threshold'), 
                intensity: 'hard', 
                description: 'Push hard for 1 minute.' 
              },
              { 
                name: 'Recovery', 
                duration: `${config.cycleStructure.recovery1} min`, 
                pace: getPace('recovery'), 
                intensity: 'recovery', 
                description: 'Slow down and recover.' 
              },
              { 
                name: 'Tempo effort', 
                duration: `${config.cycleStructure.tempoEffort} min`, 
                pace: getPace('tempo'), 
                intensity: 'hard', 
                description: 'Steady tempo pace, controlled effort.' 
              },
              { 
                name: 'Recovery', 
                duration: `${config.cycleStructure.recovery2} min`, 
                pace: getPace('recovery'), 
                intensity: 'recovery', 
                description: 'Slow down and recover.' 
              },
              { 
                name: 'Sprint', 
                duration: '30s', 
                pace: getPace('anaerobic'), 
                intensity: 'max', 
                description: 'All-out sprint effort.' 
              },
              { 
                name: 'Recovery', 
                duration: '90s', 
                pace: getPace('recovery'), 
                intensity: 'recovery', 
                description: 'Slow down and recover.' 
              },
            ],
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
