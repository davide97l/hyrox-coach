/**
 * Block Helpers
 * 
 * Utility functions for building workout blocks and steps.
 */

import { WorkoutBlock, WorkoutStep } from '@/types';

/**
 * Create a rest step between exercises
 */
export function createRestStep(duration: string, description?: string): WorkoutStep {
  return {
    name: 'Rest',
    duration,
    intensity: 'recovery' as const,
    description: description || 'Catch breath, stay focused for next effort.',
  };
}

/**
 * Add rest steps between exercises in a list
 * Inserts rest after each exercise except the last one
 */
export function addRestBetweenExercises(
  exercises: WorkoutStep[],
  defaultRest: string
): WorkoutStep[] {
  const result: WorkoutStep[] = [];
  
  exercises.forEach((exercise, index) => {
    result.push(exercise);
    
    // Add rest after each exercise except the last
    if (index < exercises.length - 1) {
      const restDuration = exercise.rest || defaultRest;
      result.push(createRestStep(restDuration));
    }
  });
  
  return result;
}

/**
 * Build a complete workout from warmup, main set, and cooldown
 */
export function buildWorkout(
  warmup: WorkoutBlock,
  mainSet: WorkoutBlock,
  cooldown: WorkoutBlock
): WorkoutBlock[] {
  return [warmup, mainSet, cooldown];
}

/**
 * Create a main set block with steps
 */
export function createMainSet(
  steps: WorkoutStep[],
  name: string = 'Main Set'
): WorkoutBlock {
  return {
    name,
    steps,
  };
}

/**
 * Create a circuit/AMRAP main set block
 */
export function createCircuitMainSet(
  amrapMinutes: number,
  circuitSteps: WorkoutStep[],
  restBetweenRounds: number
): WorkoutBlock {
  return {
    name: 'Main Set - Circuit',
    steps: [
      {
        name: `AMRAP ${amrapMinutes} min`,
        description: `AMRAP_DESC:${restBetweenRounds}`,
        intensity: 'hard',
        circuitSteps,
      },
    ],
  };
}
