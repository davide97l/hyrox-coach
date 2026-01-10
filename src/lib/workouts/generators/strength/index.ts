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
export { UPPER_STRENGTH_CONFIG } from './upper.config';
export { LOWER_STRENGTH_CONFIG } from './lower.config';
export { FULL_BODY_CONFIG } from './fullBody.config';
export { POWER_CONFIG } from './power.config';

// Types
export type { UpperStrengthResult } from './upper';
export type { LowerStrengthResult } from './lower';
export type { FullBodyResult } from './fullBody';
export type { PowerResult } from './power';
