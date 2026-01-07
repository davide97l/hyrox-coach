/**
 * Plan Duration Configuration
 * 
 * Base workout durations by weekly availability.
 * These are starting points that get scaled by fitness level and week multipliers.
 * 
 * To modify workout lengths:
 *   - Adjust the base values below
 *   - run: Running workout base duration (minutes)
 *   - strength: Strength workout base duration (minutes)
 *   - hyrox: Hyrox-specific workout base duration (minutes)
 */

export interface BaseDurations {
  run: number;
  strength: number;
  hyrox: number;
}

/**
 * Base durations by weekly availability (training days per week)
 * 
 * Fewer days = slightly longer per session
 * More days = shorter sessions to allow recovery
 */
export const BASE_DURATIONS: Record<number, BaseDurations> = {
  3: { run: 40, strength: 45, hyrox: 55 },
  4: { run: 45, strength: 50, hyrox: 60 },
  5: { run: 45, strength: 50, hyrox: 60 },
  6: { run: 50, strength: 50, hyrox: 60 },
  7: { run: 45, strength: 45, hyrox: 55 },
};

/**
 * Duration multipliers for different run types
 */
export const RUN_TYPE_MULTIPLIERS = {
  easy: 0.7,      // Shorter, recovery-focused
  aerobic: 1.0,   // Standard duration
  tempo: 1.0,     // Standard duration
  long: 1.6,      // Extended duration for endurance
  fartlek: 1.0,   // Standard duration
  intervals: 0.9, // Slightly shorter (high intensity)
};

/**
 * Week multipliers for periodization
 */
export const WEEK_MULTIPLIERS = {
  recovery: 0.65,  // Every 4th week
  taper: 0.7,      // Last 2 weeks before race
  baseProgression: 0.02, // 2% increase per week
};

/**
 * Fitness level multipliers
 */
export const FITNESS_MULTIPLIERS = {
  beginner: 0.75,
  intermediate: 0.9,
  advanced: 1.0,
  elite: 1.1,
};

/**
 * Pro category bonus multiplier
 */
export const PRO_CATEGORY_MULTIPLIER = 1.05;
