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
import { formatRest } from '../../rules/intensityRules';
import { HYROX_FUNCTIONAL_CONFIG } from './functional.config';
import { HYROX_FUNCTIONAL_EXERCISES } from '../../steps';
import { buildStep } from '../../steps';

export interface HyroxFunctionalResult {
  blocks: WorkoutBlock[];
  description: string;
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
  const selectedExercises = shuffleArray(HYROX_FUNCTIONAL_EXERCISES).slice(0, config.exerciseCount);
  
  // Build exercise steps with rest between them
  const exerciseSteps: WorkoutStep[] = [];
  
  selectedExercises.forEach((exercise, index) => {
    // Determine sets (some exercises get fewer sets)
    const isReducedSet = config.reducedSetStepIds.includes(exercise.id);
    const exerciseSets = isReducedSet ? Math.max(2, baseSets - 1) : baseSets;
    
    // Determine rest period
    const exerciseRest = exercise.id === 'sled-push' ? sledRest : rest;
    const stepId = exercise.id;

    // Add exercise step
    exerciseSteps.push(
      buildStep(stepId, {
        sets: exerciseSets,
        reps: exercise.reps,
        distanceLabel: exercise.distance,
        intensity: 'hard',
        restLabel: exerciseRest,
        description: applyWeights(exercise.descriptionTemplate, weights),
      })
    );
    
    // Add rest between exercises (except after last)
    if (index < selectedExercises.length - 1) {
      exerciseSteps.push(
        buildStep('hyrox-rest', {
          durationLabel: exerciseRest,
          description: 'Catch breath, stay focused for next effort.',
        })
      );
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
