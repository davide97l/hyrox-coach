/**
 * Hyrox Circuit Generator
 * 
 * Creates Hyrox AMRAP circuit workouts.
 * Uses config for all values - no magic numbers here.
 */

import { WorkoutBlock, WorkoutStep, HyroxCategory } from '@/types';
import { WorkoutIntensity } from '@/types';
import { getHyroxWeights, HyroxWeights } from '../../workoutCommon';
import { shuffleArray } from '../../utils/random';
import { hyroxWarmup } from '../../builders/warmup';
import { hyroxCooldown } from '../../builders/cooldown';
import { HYROX_CIRCUIT_CONFIG } from './circuit.config';
import { HYROX_CIRCUIT_EXERCISES } from '../../steps';
import { buildStep } from '../../steps';

export interface HyroxCircuitResult {
  blocks: WorkoutBlock[];
  description: string;
}

/**
 * Replace weight placeholders in description
 */
function applyWeights(template: string, weights: HyroxWeights): string {
  return template
    .replace('{farmersCarry}', weights.farmersCarry)
    .replace('{wallBall}', weights.wallBall)
    .replace('{lunges}', weights.lunges)
    .replace('{sledPush}', weights.sledPush)
    .replace('{sledPull}', weights.sledPull);
}

export function generateHyroxCircuit(
  intensity: WorkoutIntensity,
  gender: 'male' | 'female',
  category: HyroxCategory
): HyroxCircuitResult {
  const config = HYROX_CIRCUIT_CONFIG;
  const weights = getHyroxWeights(gender, category);
  
  // Get values from config
  const amrapDuration = config.durationByIntensity[intensity];
  const restBetweenRounds = config.restByIntensity[intensity];
  
  // Build circuit steps with weights applied
  const circuitSteps: WorkoutStep[] = shuffleArray(HYROX_CIRCUIT_EXERCISES).map(exercise => {
    return buildStep(exercise.id, {
      distanceLabel: exercise.distance,
      reps: exercise.reps,
      intensity: 'hard',
      description: applyWeights(exercise.descriptionTemplate, weights),
    });
  });
  
  return {
    description: config.description,
    blocks: [
      hyroxWarmup(),
      {
        name: 'Main Set - Circuit',
        steps: [
          buildStep('amrap', {
            durationMinutes: amrapDuration,
            intensity: 'hard',
            description: `AMRAP_DESC:${restBetweenRounds}`,
            circuitSteps,
          }),
        ],
      },
      hyroxCooldown(),
    ],
  };
}
