/**
 * Upper Body Strength Generator
 * 
 * Creates upper body strength workouts.
 * Uses config for all values - no magic numbers here.
 */

import { WorkoutBlock, WorkoutStep } from '@/types';
import { WorkoutIntensity } from '@/types';
import { getGymWeights, GymWeights } from '../../workoutCommon';
import { shuffleArray } from '../../utils/random';
import { strengthWarmup } from '../../builders/warmup';
import { strengthCooldown } from '../../builders/cooldown';
import { 
  UPPER_STRENGTH_CONFIG, 
  UPPER_EXERCISE_POOL, 
  StrengthExercise 
} from './upper.config';

export interface UpperStrengthResult {
  blocks: WorkoutBlock[];
  description: string;
}

/**
 * Format rest seconds into readable string
 */
function formatRest(seconds: number): string {
  if (seconds >= 120) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return secs > 0 ? `${mins} min ${secs}s` : `${mins} min`;
  }
  return `${seconds}s`;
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
  tier: StrengthExercise['tier'], 
  intensity: WorkoutIntensity,
  config: typeof UPPER_STRENGTH_CONFIG
): string {
  switch (tier) {
    case 'primary':
      return formatRest(config.primaryRestByIntensity[intensity]);
    case 'secondary':
      return formatRest(config.secondaryRestByIntensity[intensity]);
    case 'accessory':
      return formatRest(config.accessoryRestByIntensity[intensity]);
  }
}

export function generateUpperStrength(
  intensity: WorkoutIntensity,
  gender: 'male' | 'female',
  fitnessLevel: string
): UpperStrengthResult {
  const config = UPPER_STRENGTH_CONFIG;
  const weights = getGymWeights(gender, fitnessLevel);
  
  // Get base sets from config
  const baseSets = config.setsByIntensity[intensity];
  
  // Pick random exercises from pool
  const selectedExercises = shuffleArray(UPPER_EXERCISE_POOL).slice(0, config.exerciseCount);
  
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
    
    // Add exercise step
    exerciseSteps.push({
      name: exercise.name,
      sets: exerciseSets,
      reps: exercise.reps,
      intensity: stepIntensity,
      rest,
      description: applyWeight(exercise.descriptionTemplate, exercise.weightKey, weights),
    });
    
    // Add rest between exercises (except after last)
    if (index < selectedExercises.length - 1) {
      exerciseSteps.push({
        name: 'Rest',
        duration: rest,
        intensity: 'recovery' as const,
        description: 'Catch breath, stay focused for next effort.',
      });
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
