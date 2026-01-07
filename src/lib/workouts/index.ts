/**
 * Workouts Module Index
 * 
 * Main entry point for the refactored workout generation system.
 * 
 * Structure:
 * - generators/  - Individual workout type generators
 * - builders/    - Warmup, cooldown, block helpers
 * - rules/       - Intensity and duration rules
 * - utils/       - Random helpers, duration calculator
 */

// Generators
export * from './generators';

// Builders
export * from './builders';

// Rules
export * from './rules';

// Utils
export { getRandomElement, shuffleArray, pickRandom } from './utils/random';
export { estimateWorkoutDuration } from './utils/durationCalculator';
