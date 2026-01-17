/**
 * Full Body Strength Generator
 * 
 * Creates comprehensive full-body strength workouts.
 * Balances upper body, lower body, push, and pull movements.
 */

import { WorkoutBlock, WorkoutStep } from '@/types';
import { WorkoutIntensity } from '@/types';
import { getGymWeights, GymWeights, StrengthAnthropometrics, getScaledStrengthReps } from '../../workoutCommon';
import { shuffleArray } from '../../utils/random';
import { strengthWarmup } from '../../builders/warmup';
import { strengthCooldown } from '../../builders/cooldown';
import { formatTime } from '../../../formatters';
import { FULL_BODY_CONFIG } from './fullBody.config';
import { FULL_BODY_STRENGTH_EXERCISES } from '../../steps';
import { buildStep } from '../../steps';

export interface FullBodyResult {
  blocks: WorkoutBlock[];
  description: string;
}

/**
 * Replace weight placeholders in description
 */
function applyWeights(template: string, weights: GymWeights): string {
  return template
    .replace('{squatWeight}', weights.squat)
    .replace('{deadliftWeight}', weights.deadlift)
    .replace('{benchWeight}', weights.benchPress)
    .replace('{rowWeight}', weights.dumbbellRow || weights.bentOverRow)
    .replace('{pressWeight}', weights.overheadPress)
    .replace('{lungeWeight}', weights.gobletSquat);
}

export function generateFullBodyStrength(
  intensity: WorkoutIntensity,
  gender: 'male' | 'female',
  fitnessLevel: string,
  anthropometrics?: StrengthAnthropometrics
): FullBodyResult {
  const config = FULL_BODY_CONFIG;
  const weights = getGymWeights(gender, fitnessLevel, anthropometrics);
  
  // Get values from config
  const sets = config.setsByIntensity[intensity];
  const compoundRest = formatTime(config.compoundRestByIntensity[intensity]);
  const accessoryRest = formatTime(config.accessoryRestByIntensity[intensity]);
  
  // Select exercises: ensure we have compound + accessory balance
  const compounds = FULL_BODY_STRENGTH_EXERCISES.filter(e => e.type === 'compound');
  const accessories = FULL_BODY_STRENGTH_EXERCISES.filter(e => e.type === 'accessory');
  
  // Pick 3 compounds + 3 accessories
  const selectedCompounds = shuffleArray(compounds).slice(0, 3);
  const selectedAccessories = shuffleArray(accessories).slice(0, 3);
  const selectedExercises = [...selectedCompounds, ...selectedAccessories];
  
  // Build exercise steps with rest between them
  const exerciseSteps: WorkoutStep[] = [];
  
  selectedExercises.forEach((exercise, index) => {
    const rest = exercise.type === 'compound' ? compoundRest : accessoryRest;
    const stepId = exercise.id;
    const description = applyWeights(exercise.descriptionTemplate, weights);
    const scaledReps = getScaledStrengthReps(stepId, exercise.reps, fitnessLevel);
    
    // Add exercise step
    exerciseSteps.push(
      buildStep(stepId, {
        sets,
        reps: scaledReps,
        intensity: 'hard',
        restLabel: rest,
        description,
      })
    );
    
    // Add rest between exercises (except after last)
    if (index < selectedExercises.length - 1) {
      exerciseSteps.push(
        buildStep('rest-between-exercises', {
          durationLabel: rest,
          description: 'Recover, prepare for next exercise',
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
