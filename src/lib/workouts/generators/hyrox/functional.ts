/**
 * Hyrox Functional Generator
 * 
 * Creates Hyrox-specific functional training workouts.
 * Uses config for all values - no magic numbers here.
 */

import { WorkoutBlock, WorkoutStep, HyroxCategory, HyroxEquipment } from '@/types';
import { WorkoutIntensity } from '@/types';
import { applyHyroxWeights, getHyroxStationWeight, getHyroxWeights } from '../../workoutCommon';
import { shuffleArray } from '../../utils/random';
import { hyroxWarmup } from '../../builders/warmup';
import { hyroxCooldown } from '../../builders/cooldown';
import { formatTime } from '../../../formatters';
import { HYROX_FUNCTIONAL_CONFIG } from './functional.config';
import { HYROX_FUNCTIONAL_EXERCISES } from '../../steps';
import { buildStep } from '../../steps';
import { filterExercisesByEquipment, getEquipmentSubstitution } from '../../utils/equipmentFilter';

export interface HyroxFunctionalResult {
  blocks: WorkoutBlock[];
  description: string;
}

export function generateHyroxFunctional(
  intensity: WorkoutIntensity,
  gender: 'male' | 'female',
  category: HyroxCategory,
  availableEquipment?: HyroxEquipment[]
): HyroxFunctionalResult {
  const config = HYROX_FUNCTIONAL_CONFIG;
  const weights = getHyroxWeights(gender, category);
  
  // Get values from config
  const baseSets = config.setsByIntensity[intensity];
  const rest = formatTime(config.restByIntensity[intensity]);
  const sledRest = formatTime(config.sledRestByIntensity[intensity]);
  
  // Pick random exercises from pool (filtered by equipment)
  const allowedExercises = filterExercisesByEquipment(HYROX_FUNCTIONAL_EXERCISES, availableEquipment);
  const exerciseCount = Math.min(config.exerciseCount, allowedExercises.length);
  const selectedExercises = shuffleArray(allowedExercises).slice(0, exerciseCount);
  
  // Build exercise steps with rest between them
  const exerciseSteps: WorkoutStep[] = [];
  
  selectedExercises.forEach((exercise, index) => {
    // Determine sets (some exercises get fewer sets)
    const isReducedSet = config.reducedSetStepIds.includes(exercise.id);
    const exerciseSets = isReducedSet ? Math.max(2, baseSets - 1) : baseSets;
    
    // Determine rest period
    const exerciseRest = exercise.id === 'sled-push' ? sledRest : rest;
    const stepId = exercise.id;
    const sub = getEquipmentSubstitution(stepId, availableEquipment);

    // Add exercise step
    exerciseSteps.push(
      buildStep(stepId, {
        sets: exerciseSets,
        reps: sub?.reps ?? exercise.reps,
        distanceLabel: exercise.distance,
        intensity: 'hard',
        restLabel: exerciseRest,
        name: sub?.name,
        description: sub?.description ?? applyHyroxWeights(exercise.descriptionTemplate, weights),
        weight: sub ? undefined : getHyroxStationWeight(stepId, weights),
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
