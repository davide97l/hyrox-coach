/**
 * Power Development Generator
 * 
 * Creates explosive power workouts with Olympic lifts, jumps, and ballistic movements.
 * Focuses on rate of force development.
 */

import { WorkoutBlock, WorkoutStep } from '@/types';
import { WorkoutIntensity } from '@/types';
import { getGymWeights, GymWeights, StrengthAnthropometrics, getScaledStrengthReps } from '../../workoutCommon';
import { shuffleArray } from '../../utils/random';
import { strengthWarmup } from '../../builders/warmup';
import { strengthCooldown } from '../../builders/cooldown';
import { formatTime } from '../../../formatters';
import { POWER_CONFIG } from './power.config';
import { POWER_STRENGTH_EXERCISES } from '../../steps';
import { buildStep } from '../../steps';

export interface PowerResult {
  blocks: WorkoutBlock[];
  description: string;
}

/**
 * Replace weight placeholders in description
 */
function applyWeights(template: string, weights: GymWeights): string {
  return template
    .replace('{cleanWeight}', weights.powerClean)
    .replace('{swingWeight}', weights.kettlebellSwing)
    .replace('{pressWeight}', weights.overheadPress);
}

function getWeightValue(stepId: string, weights: GymWeights): string | undefined {
  switch (stepId) {
    case 'power-cleans':
      return weights.powerClean;
    case 'kettlebell-swings':
      return weights.kettlebellSwing;
    case 'push-press':
      return weights.overheadPress;
    default:
      return undefined;
  }
}

export function generatePowerStrength(
  intensity: WorkoutIntensity,
  gender: 'male' | 'female',
  fitnessLevel: string,
  anthropometrics?: StrengthAnthropometrics
): PowerResult {
  const config = POWER_CONFIG;
  const weights = getGymWeights(gender, fitnessLevel, anthropometrics);
  
  // Get values from config
  const sets = config.setsByIntensity[intensity];
  const rest = formatTime(config.restByIntensity[intensity]);
  
  // Pick random exercises from pool
  const selectedExercises = shuffleArray(POWER_STRENGTH_EXERCISES).slice(0, config.exerciseCount);
  
  // Build exercise steps with rest between them
  const exerciseSteps: WorkoutStep[] = [];
  
  selectedExercises.forEach((exercise, index) => {
    // Add exercise step
    const stepId = exercise.id;
    const description = applyWeights(exercise.descriptionTemplate, weights);
    const weightValue = getWeightValue(stepId, weights);
    const scaledReps = getScaledStrengthReps(stepId, exercise.reps, fitnessLevel);

    exerciseSteps.push(
      buildStep(stepId, {
        sets,
        reps: scaledReps,
        intensity: 'max',
        restLabel: rest,
        description,
        weight: weightValue,
      })
    );
    
    // Add rest between exercises (except after last)
    if (index < selectedExercises.length - 1) {
      exerciseSteps.push(
        buildStep('rest-between-exercises', {
          durationLabel: rest,
          description: 'Full recovery, maintain quality on next set',
        })
      );
    }
  });
  
  return {
    description: config.description,
    blocks: [
      strengthWarmup(),
      { name: 'Main Set', steps: exerciseSteps },
      strengthCooldown(),
    ],
  };
}
