/**
 * Power Development Generator
 * 
 * Creates explosive power workouts with Olympic lifts, jumps, and ballistic movements.
 * Focuses on rate of force development.
 */

import { WorkoutBlock, WorkoutStep } from '@/types';
import { WorkoutIntensity } from '@/types';
import { getGymWeights, GymWeights } from '../../workoutCommon';
import { shuffleArray } from '../../utils/random';
import { strengthWarmup } from '../../builders/warmup';
import { strengthCooldown } from '../../builders/cooldown';
import { 
  POWER_CONFIG, 
  POWER_EXERCISES 
} from './power.config';

export interface PowerResult {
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
    .replace('{cleanWeight}', weights.powerClean)
    .replace('{swingWeight}', weights.kettlebellSwing)
    .replace('{pressWeight}', weights.overheadPress);
}

export function generatePowerStrength(
  intensity: WorkoutIntensity,
  gender: 'male' | 'female',
  fitnessLevel: string
): PowerResult {
  const config = POWER_CONFIG;
  const weights = getGymWeights(gender, fitnessLevel);
  
  // Get values from config
  const sets = config.setsByIntensity[intensity];
  const rest = formatRest(config.restByIntensity[intensity]);
  
  // Pick random exercises from pool
  const selectedExercises = shuffleArray(POWER_EXERCISES).slice(0, config.exerciseCount);
  
  // Build exercise steps with rest between them
  const exerciseSteps: WorkoutStep[] = [];
  
  selectedExercises.forEach((exercise, index) => {
    // Add exercise step
    exerciseSteps.push({
      name: exercise.name,
      sets,
      reps: exercise.reps,
      intensity: 'max' as const,
      rest,
      description: applyWeights(exercise.description, weights),
    });
    
    // Add rest between exercises (except after last)
    if (index < selectedExercises.length - 1) {
      exerciseSteps.push({
        name: 'Rest',
        duration: rest,
        intensity: 'recovery' as const,
        description: 'Full recovery, maintain quality on next set',
      });
    }
  });
  
  return {
    description: config.description,
    blocks: [
      strengthWarmup(),
      { name: 'Power Development', steps: exerciseSteps },
      strengthCooldown(),
    ],
  };
}
