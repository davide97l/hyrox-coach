/**
 * Upper Body Strength Generator
 * 
 * Creates upper body strength workouts.
 * Uses config for all values - no magic numbers here.
 */

import { WorkoutBlock, WorkoutStep } from '@/types';
import { WorkoutIntensity } from '@/types';
import { getGymWeights, GymWeights, StrengthAnthropometrics, getScaledStrengthReps } from '../../workoutCommon';
import { shuffleArray } from '../../utils/random';
import { strengthWarmup } from '../../builders/warmup';
import { strengthCooldown } from '../../builders/cooldown';
import { formatTime } from '../../../formatters';
import { UPPER_STRENGTH_CONFIG } from './upper.config';
import { 
  UPPER_STRENGTH_EXERCISES,
  type StrengthExerciseDefinition,
} from '../../steps';
import { buildStep } from '../../steps';

export interface UpperStrengthResult {
  blocks: WorkoutBlock[];
  description: string;
}

/**
 * Apply weight to description template
 */
function applyWeight(template: string, weightKey: string | undefined, weights: GymWeights): string {
  if (!weightKey) return template;
  const weight = weights[weightKey as keyof GymWeights] || '';
  return template.replace('{weight}', weight);
}

/**
 * Get rest period based on exercise tier and intensity
 */
function getRestForTier(
  tier: StrengthExerciseDefinition['tier'], 
  intensity: WorkoutIntensity,
  config: typeof UPPER_STRENGTH_CONFIG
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

export function generateUpperStrength(
  intensity: WorkoutIntensity,
  gender: 'male' | 'female',
  fitnessLevel: string,
  anthropometrics?: StrengthAnthropometrics
): UpperStrengthResult {
  const config = UPPER_STRENGTH_CONFIG;
  const weights = getGymWeights(gender, fitnessLevel, anthropometrics);
  
  // Get base sets from config
  const baseSets = config.setsByIntensity[intensity];
  
  // Pick random exercises from pool
  const selectedExercises = shuffleArray(UPPER_STRENGTH_EXERCISES).slice(0, config.exerciseCount);
  
  // Build exercise steps with rest between them
  const exerciseSteps: WorkoutStep[] = [];
  
  selectedExercises.forEach((exercise, index) => {
    // Determine sets (secondary exercises get 1 fewer set)
    const exerciseSets = exercise.tier === 'secondary' 
      ? Math.max(2, baseSets - 1) 
      : exercise.tier === 'accessory' ? 3 : baseSets;
    
    // Get rest for this tier
    const rest = getRestForTier(exercise.tier, intensity, config);
    
    // Determine intensity label
    const stepIntensity = exercise.tier === 'accessory' ? 'moderate' as const : 'hard' as const;
    const stepId = exercise.id;
    const appliedDescription = applyWeight(exercise.descriptionTemplate, exercise.weightKey, weights);
    const weightValue = exercise.weightKey ? weights[exercise.weightKey as keyof GymWeights] : undefined;
    const scaledReps = getScaledStrengthReps(stepId, exercise.reps, fitnessLevel);

    // Add exercise step
    exerciseSteps.push(
      buildStep(stepId, {
        sets: exerciseSets,
        reps: scaledReps,
        intensity: stepIntensity,
        restLabel: rest,
        description: appliedDescription,
        weight: weightValue,
      })
    );
    
    // Add rest between exercises (except after last)
    if (index < selectedExercises.length - 1) {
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
