/**
 * Fitness Level Configuration
 * 
 * Determines athlete fitness level based on Hyrox PB times.
 * Used to scale workout volume and intensity appropriately.
 */

import { generationParams } from '@/lib/workouts/generationParams';

export type FitnessLevel = 'beginner' | 'intermediate' | 'advanced' | 'elite';

/**
 * Determine fitness level from Hyrox PB time
 */
export function getFitnessLevel(hyroxPBSeconds: number | undefined): FitnessLevel {
  if (!hyroxPBSeconds) return 'intermediate';
  
  const pbMinutes = hyroxPBSeconds / 60;
  const thresholds = generationParams.hyroxFitnessThresholds;
  
  if (pbMinutes < thresholds.eliteMinutes) return 'elite';
  if (pbMinutes < thresholds.advancedMinutes) return 'advanced';
  if (pbMinutes > thresholds.beginnerMinutes) return 'beginner';
  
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
