/**
 * Fitness Level Configuration
 * 
 * Determines athlete fitness level based on Hyrox PB times.
 * Used to scale workout volume and intensity appropriately.
 */

export type FitnessLevel = 'beginner' | 'intermediate' | 'advanced' | 'elite';

/**
 * PB thresholds in minutes for fitness level classification
 * 
 * Based on typical Hyrox finishing times:
 *   - Elite: <65 min (top competitors)
 *   - Advanced: 65-75 min (experienced athletes)
 *   - Intermediate: 75-100 min (most participants)
 *   - Beginner: >100 min (new to Hyrox)
 */
export const FITNESS_THRESHOLDS = {
  elite: 65,        // Under 65 minutes
  advanced: 75,     // Under 75 minutes
  beginner: 100,    // Over 100 minutes
  // Everything else = intermediate
};

/**
 * Determine fitness level from Hyrox PB time
 */
export function getFitnessLevel(hyroxPBSeconds: number | undefined): FitnessLevel {
  if (!hyroxPBSeconds) return 'intermediate';
  
  const pbMinutes = hyroxPBSeconds / 60;
  
  if (pbMinutes < FITNESS_THRESHOLDS.elite) return 'elite';
  if (pbMinutes < FITNESS_THRESHOLDS.advanced) return 'advanced';
  if (pbMinutes > FITNESS_THRESHOLDS.beginner) return 'beginner';
  
  return 'intermediate';
}

/**
 * Get the appropriate Hyrox PB based on category
 */
export function getHyroxPB(
  category: 'open' | 'pro',
  openPB: number | undefined,
  proPB: number | undefined
): number | undefined {
  return category === 'pro' ? proPB : openPB;
}
