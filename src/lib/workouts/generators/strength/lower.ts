/**
 * Lower Body Strength Generator
 * 
 * Creates lower body strength workouts.
 * Uses config for all values - no magic numbers here.
 */

import { WorkoutBlock, WorkoutStep, HyroxCategory } from '@/types';
import { WorkoutIntensity } from '@/types';
import { getGymWeights, getHyroxWeights, GymWeights, HyroxWeights, StrengthAnthropometrics, getScaledStrengthReps } from '../../workoutCommon';
import { shuffleArray } from '../../utils/random';
import { strengthWarmup } from '../../builders/warmup';
import { strengthCooldown } from '../../builders/cooldown';
import { formatTime } from '../../../formatters';
import { LOWER_STRENGTH_CONFIG } from './lower.config';
import {
  LOWER_STRENGTH_EXERCISES,
  type StrengthExerciseDefinition,
} from '../../steps';
import { buildStep } from '../../steps';

export interface LowerStrengthResult {
  blocks: WorkoutBlock[];
  description: string;
}

/**
 * Apply weight to description template
 */
function applyWeights(
  template: string, 
  exercise: StrengthExerciseDefinition,
  gymWeights: GymWeights,
  hyroxWeights: HyroxWeights
): string {
  if (exercise.useHyroxWeight) {
    return template
      .replace('{lunges}', hyroxWeights.lunges)
      ;
  }
  if (exercise.weightKey) {
    const weight = gymWeights[exercise.weightKey as keyof GymWeights] || '';
    return template.replace('{gym}', weight);
  }
  return template;
}

function getWeightValue(
  exercise: StrengthExerciseDefinition,
  gymWeights: GymWeights,
  hyroxWeights: HyroxWeights
): string | undefined {
  if (exercise.useHyroxWeight) return hyroxWeights.lunges;
  if (exercise.weightKey) return gymWeights[exercise.weightKey as keyof GymWeights];
  return undefined;
}

/**
 * Get rest period based on exercise tier and intensity
 */
function getRestForTier(
  tier: StrengthExerciseDefinition['tier'], 
  intensity: WorkoutIntensity,
  config: typeof LOWER_STRENGTH_CONFIG
): string {
  switch (tier) {
    case 'primary':
      return formatTime(config.primaryRestByIntensity[intensity]) ?? '';
    case 'secondary':
      return formatTime(config.secondaryRestByIntensity[intensity]) ?? '';
    case 'accessory':
      return formatTime(config.accessoryRestByIntensity[intensity]) ?? '';
  }
}

export function generateLowerStrength(
  intensity: WorkoutIntensity,
  gender: 'male' | 'female',
  fitnessLevel: string,
  category: HyroxCategory,
  anthropometrics?: StrengthAnthropometrics
): LowerStrengthResult {
  const config = LOWER_STRENGTH_CONFIG;
  const gymWeights = getGymWeights(gender, fitnessLevel, anthropometrics);
  const hyroxWeights = getHyroxWeights(gender, category);
  
  // Get base sets from config
  const baseSets = config.setsByIntensity[intensity];
  
  // Pick random exercises from pool
  const selectedExercises = shuffleArray(LOWER_STRENGTH_EXERCISES).slice(0, config.exerciseCount);
  
  // Build exercise steps with rest between them
  const exerciseSteps: WorkoutStep[] = [];
  
  selectedExercises.forEach((exercise, index) => {
    // Get rest for this tier
    const rest = getRestForTier(exercise.tier, intensity, config);
    const weightValue = getWeightValue(exercise, gymWeights, hyroxWeights);
    const stepId = exercise.id;
    const description = applyWeights(exercise.descriptionTemplate, exercise, gymWeights, hyroxWeights);
    const scaledReps = getScaledStrengthReps(stepId, exercise.reps, fitnessLevel);
    
    // For duration-based exercises (like plank), don't use sets
    if (exercise.duration) {
      exerciseSteps.push(
        buildStep(stepId, {
          durationLabel: exercise.duration,
          intensity: 'moderate',
          description,
          weight: weightValue,
        })
      );
    } else {
      // Determine sets (secondary exercises get 1 fewer set)
      const exerciseSets = exercise.tier === 'secondary' 
        ? Math.max(2, baseSets - 1) 
        : exercise.tier === 'accessory' ? (exercise.name === 'Calf Raises' ? 4 : 3) : baseSets;
      
      // Determine intensity label
      const stepIntensity = exercise.tier === 'accessory' ? 'moderate' as const : 'hard' as const;
      
      exerciseSteps.push(
        buildStep(stepId, {
          sets: exerciseSets,
          reps: scaledReps,
          intensity: stepIntensity,
          restLabel: rest,
          description,
          weight: weightValue,
        })
      );
    }
    
    // Add rest between exercises (except after last)
    if (index < selectedExercises.length - 1 && !exercise.duration) {
      exerciseSteps.push(
        buildStep('rest-between-exercises', {
          durationLabel: rest,
          description: 'Catch breath, stay focused for next effort.',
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
