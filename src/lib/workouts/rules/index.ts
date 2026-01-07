/**
 * Rules Index
 * 
 * Re-exports all rules for convenient importing:
 *   import { INTENSITY, RUN_DURATION, AMRAP_DURATION } from '@/lib/workouts/rules';
 */

export {
  INTENSITY,
  INTENSITY_SETS,
  INTENSITY_REST,
  formatRest,
  getRestPeriod,
} from './intensityRules';

export {
  RUN_DURATION,
  INTERVAL_REPS,
  INTERVAL_REST,
  AMRAP_DURATION,
  AMRAP_REST,
  WARMUP_DURATION,
  COOLDOWN_DURATION,
} from './durationRules';
