/**
 * Full Body Strength Generator
 * 
 * Creates comprehensive full-body strength workouts.
 * Balances upper body, lower body, push, and pull movements.
 */

import { WorkoutBlock, WorkoutStep } from '@/types';
import { WorkoutIntensity } from '@/types';
import { getGymWeights, GymWeights } from '../../workoutCommon';
import { shuffleArray } from '../../utils/random';
import { strengthWarmup } from '../../builders/warmup';
import { strengthCooldown } from '../../builders/cooldown';
import { 
  FULL_BODY_CONFIG, 
  FULL_BODY_EXERCISES,
  FullBodyExercise 
} from './fullBody.config';

export interface FullBodyResult {
  blocks: WorkoutBlock[];
  description: string;
}

/**
 * Format rest seconds into readable string
 */
function formatRest(seconds: number): string {
  if (seconds >= 60) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return secs > 0 ? `${mins} min ${secs}s` : `${mins} min`;
  }
  return `${seconds}s`;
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
  fitnessLevel: string
): FullBodyResult {
  const config = FULL_BODY_CONFIG;
  const weights = getGymWeights(gender, fitnessLevel);
  
  // Get values from config
  const sets = config.setsByIntensity[intensity];
  const compoundRest = formatRest(config.compoundRestByIntensity[intensity]);
  const accessoryRest = formatRest(config.accessoryRestByIntensity[intensity]);
  
  // Select exercises: ensure we have compound + accessory balance
  const compounds = FULL_BODY_EXERCISES.filter(e => e.type === 'compound');
  const accessories = FULL_BODY_EXERCISES.filter(e => e.type === 'accessory');
  
  // Pick 3 compounds + 3 accessories
  const selectedCompounds = shuffleArray(compounds).slice(0, 3);
  const selectedAccessories = shuffleArray(accessories).slice(0, 3);
  const selectedExercises = [...selectedCompounds, ...selectedAccessories];
  
  // Build exercise steps with rest between them
  const exerciseSteps: WorkoutStep[] = [];
  
  selectedExercises.forEach((exercise, index) => {
    const rest = exercise.type === 'compound' ? compoundRest : accessoryRest;
    
    // Add exercise step
    exerciseSteps.push({
      name: exercise.name,
      sets,
      reps: exercise.reps,
      intensity: 'hard' as const,
      rest,
      description: applyWeights(exercise.description, weights),
    });
    
    // Add rest between exercises (except after last)
    if (index < selectedExercises.length - 1) {
      exerciseSteps.push({
        name: 'Rest',
        duration: rest,
        intensity: 'recovery' as const,
        description: 'Recover, prepare for next exercise',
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
