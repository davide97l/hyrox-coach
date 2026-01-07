/**
 * Hyrox Functional Generator
 * 
 * Creates Hyrox-specific functional training workouts.
 * Uses config for all values - no magic numbers here.
 */

import { WorkoutBlock, WorkoutStep, HyroxCategory } from '@/types';
import { WorkoutIntensity } from '@/types';
import { getHyroxWeights, HyroxWeights } from '../../workoutCommon';
import { shuffleArray } from '../../utils/random';
import { hyroxWarmup } from '../../builders/warmup';
import { hyroxCooldown } from '../../builders/cooldown';
import { 
  HYROX_FUNCTIONAL_CONFIG, 
  HYROX_EXERCISE_POOL, 
  HyroxExercise 
} from './functional.config';

export interface HyroxFunctionalResult {
  blocks: WorkoutBlock[];
  description: string;
}

/**
 * Format rest seconds into readable string
 */
function formatRest(seconds: number): string {
  return `${seconds}s`;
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

export function generateHyroxFunctional(
  intensity: WorkoutIntensity,
  gender: 'male' | 'female',
  category: HyroxCategory
): HyroxFunctionalResult {
  const config = HYROX_FUNCTIONAL_CONFIG;
  const weights = getHyroxWeights(gender, category);
  
  // Get values from config
  const baseSets = config.setsByIntensity[intensity];
  const rest = formatRest(config.restByIntensity[intensity]);
  const sledRest = formatRest(config.sledRestByIntensity[intensity]);
  
  // Pick random exercises from pool
  const selectedExercises = shuffleArray(HYROX_EXERCISE_POOL).slice(0, config.exerciseCount);
  
  // Build exercise steps with rest between them
  const exerciseSteps: WorkoutStep[] = [];
  
  selectedExercises.forEach((exercise, index) => {
    // Determine sets (some exercises get fewer sets)
    const isReducedSet = config.reducedSetExercises.includes(exercise.name);
    const exerciseSets = isReducedSet ? Math.max(2, baseSets - 1) : baseSets;
    
    // Determine rest period
    const exerciseRest = exercise.name === 'Sled Push' ? sledRest : rest;
    
    // Add exercise step
    exerciseSteps.push({
      name: exercise.name,
      sets: exerciseSets,
      reps: exercise.reps,
      distance: exercise.distance,
      intensity: 'hard' as const,
      rest: exerciseRest,
      description: applyWeights(exercise.descriptionTemplate, weights),
    });
    
    // Add rest between exercises (except after last)
    if (index < selectedExercises.length - 1) {
      exerciseSteps.push({
        name: 'Rest',
        duration: exerciseRest,
        intensity: 'recovery' as const,
        description: 'Catch breath, stay focused for next effort.',
      });
    }
  });
  
  return {
    description: config.description,
    blocks: [
      hyroxWarmup(),
      { name: 'Main Set', steps: exerciseSteps },
      hyroxCooldown(),
    ],
  };
}
