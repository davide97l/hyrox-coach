/**
 * Strength Generators Index
 * 
 * Re-exports all strength workout generators:
 *   import { generateUpperStrength, generateLowerStrength } from '@/lib/workouts/generators/strength';
 */

// Generators
export { generateUpperStrength } from './upper';
export { generateLowerStrength } from './lower';
export { generateFullBodyStrength } from './fullBody';
export { generatePowerStrength } from './power';

// Configs (for those who need direct access)
export { UPPER_STRENGTH_CONFIG, UPPER_EXERCISE_POOL } from './upper.config';
export { LOWER_STRENGTH_CONFIG, LOWER_EXERCISE_POOL } from './lower.config';
export { FULL_BODY_CONFIG, FULL_BODY_EXERCISES } from './fullBody.config';
export { POWER_CONFIG, POWER_EXERCISES } from './power.config';

// Types
export type { UpperStrengthResult } from './upper';
export type { LowerStrengthResult } from './lower';
export type { FullBodyResult } from './fullBody';
export type { PowerResult } from './power';
export type { StrengthExercise } from './upper.config';
export type { LowerExercise } from './lower.config';
export type { FullBodyExercise } from './fullBody.config';
export type { PowerExercise } from './power.config';
