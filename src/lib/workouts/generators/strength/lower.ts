/**
 * Lower Body Strength Generator
 * 
 * Creates lower body strength workouts.
 * Uses config for all values - no magic numbers here.
 */

import { WorkoutBlock, WorkoutStep, HyroxCategory } from '@/types';
import { WorkoutIntensity } from '@/types';
import { getGymWeights, getHyroxWeights, GymWeights, HyroxWeights } from '../../workoutCommon';
import { shuffleArray } from '../../utils/random';
import { strengthWarmup } from '../../builders/warmup';
import { strengthCooldown } from '../../builders/cooldown';
import { 
  LOWER_STRENGTH_CONFIG, 
  LOWER_EXERCISE_POOL, 
  LowerExercise 
} from './lower.config';

export interface LowerStrengthResult {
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
function applyWeights(
  template: string, 
  exercise: LowerExercise,
  gymWeights: GymWeights,
  hyroxWeights: HyroxWeights
): string {
  if (exercise.useHyroxWeight) {
    return template.replace('{hyrox}', hyroxWeights.lunges);
  }
  if (exercise.weightKey) {
    const weight = gymWeights[exercise.weightKey as keyof GymWeights] || '';
    return template.replace('{gym}', weight);
  }
  return template;
}

/**
 * Get rest period based on exercise tier and intensity
 */
function getRestForTier(
  tier: LowerExercise['tier'], 
  intensity: WorkoutIntensity,
  config: typeof LOWER_STRENGTH_CONFIG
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

export function generateLowerStrength(
  intensity: WorkoutIntensity,
  gender: 'male' | 'female',
  fitnessLevel: string,
  category: HyroxCategory
): LowerStrengthResult {
  const config = LOWER_STRENGTH_CONFIG;
  const gymWeights = getGymWeights(gender, fitnessLevel);
  const hyroxWeights = getHyroxWeights(gender, category);
  
  // Get base sets from config
  const baseSets = config.setsByIntensity[intensity];
  
  // Pick random exercises from pool
  const selectedExercises = shuffleArray(LOWER_EXERCISE_POOL).slice(0, config.exerciseCount);
  
  // Build exercise steps with rest between them
  const exerciseSteps: WorkoutStep[] = [];
  
  selectedExercises.forEach((exercise, index) => {
    // Get rest for this tier
    const rest = getRestForTier(exercise.tier, intensity, config);
    
    // For duration-based exercises (like plank), don't use sets
    if (exercise.duration) {
      exerciseSteps.push({
        name: exercise.name,
        duration: exercise.duration,
        intensity: 'moderate' as const,
        description: applyWeights(exercise.descriptionTemplate, exercise, gymWeights, hyroxWeights),
      });
    } else {
      // Determine sets (secondary exercises get 1 fewer set)
      const exerciseSets = exercise.tier === 'secondary' 
        ? Math.max(2, baseSets - 1) 
        : exercise.tier === 'accessory' ? (exercise.name === 'Calf Raises' ? 4 : 3) : baseSets;
      
      // Determine intensity label
      const stepIntensity = exercise.tier === 'accessory' ? 'moderate' as const : 'hard' as const;
      
      exerciseSteps.push({
        name: exercise.name,
        sets: exerciseSets,
        reps: exercise.reps,
        intensity: stepIntensity,
        rest,
        description: applyWeights(exercise.descriptionTemplate, exercise, gymWeights, hyroxWeights),
      });
    }
    
    // Add rest between exercises (except after last)
    if (index < selectedExercises.length - 1 && !exercise.duration) {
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
