/**
 * Training Plan Generation Module
 * 
 * Exports the main plan generator and related utilities.
 * 
 * Note: Workout builders are now in @/lib/workouts/planBuilders
 * to share code with custom workout generation.
 */

// Main generator
export { generateTrainingPlan } from './generatePlan';

// Configuration
export * from './config';

// Schedules
export * from './schedules';

// Utilities
export * from './utils';
