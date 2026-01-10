/**
 * Steps Module - Public API
 * 
 * ARCHITECTURE:
 * - stepLibrary.ts: Step template definitions (DATA)
 * - exercisePools.ts: Exercise pool definitions (DATA)
 * - stepBuilder.ts: Build functions (LOGIC)
 * - index.ts: Re-exports (this file)
 * 
 * USAGE:
 * import { buildStep, STEP_TEMPLATES, UPPER_STRENGTH_EXERCISES } from '@/lib/workouts/steps';
 */

// Step templates and types
export { 
  STEP_TEMPLATES,
  type StepId,
  type StepTemplate,
  type StepParams,
} from './stepLibrary';

// Builder function
export { buildStep } from './stepBuilder';

// Exercise pools
export {
  // Strength
  UPPER_STRENGTH_EXERCISES,
  LOWER_STRENGTH_EXERCISES,
  FULL_BODY_STRENGTH_EXERCISES,
  POWER_STRENGTH_EXERCISES,
  // Hyrox
  HYROX_FUNCTIONAL_EXERCISES,
  HYROX_CIRCUIT_EXERCISES,
  // Types
  type StrengthExerciseDefinition,
  type HyroxExerciseDefinition,
  type FullBodyExerciseDefinition,
  type PowerExerciseDefinition,
  type StrengthTier,
} from './exercisePools';
