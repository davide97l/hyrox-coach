/**
 * Week Helper Functions
 * 
 * Utilities for determining week focus and notes.
 */

import { generationParams } from '@/lib/workouts/generationParams';

/**
 * Get the training focus for a given week
 * Based on periodization phases
 */
export function getFocusForWeek(week: number, totalWeeks: number): string {
  const phase = week / totalWeeks;
  
  if (phase <= 0.3) return 'Base Building';
  if (phase <= 0.6) return 'Strength & Endurance';
  if (phase <= 0.85) return 'Race Specific';
  return 'Taper & Peak';
}

/**
 * Get coaching notes for a given week
 */
export function getNotesForWeek(week: number, isRecovery: boolean): string {
  if (isRecovery) {
    return 'Recovery week - reduce intensity and focus on technique. Listen to your body.';
  }
  
  if (week === 1) {
    return 'Focus on learning the movements and establishing good habits this week.';
  }
  
  return 'Push hard but prioritize recovery. Nutrition and sleep are crucial for adaptation.';
}

/**
 * Get the week phase based on position in training plan
 */
export function getWeekPhase(week: number, totalWeeks: number): 'base' | 'build' | 'peak' {
  const ratio = week / totalWeeks;
  if (ratio <= 0.3) return 'base';
  if (ratio <= 0.8) return 'build';
  return 'peak';
}

/**
 * Determine if this is a recovery week (every 4th week)
 */
export function isRecoveryWeek(week: number): boolean {
  return week % 4 === 0;
}

/**
 * Determine if this is a taper week (last 2 weeks before race)
 */
export function isTaperWeek(week: number, totalWeeks: number): boolean {
  return week >= totalWeeks - 1;
}

/**
 * Calculate week multiplier for periodization
 * - Recovery weeks: 65% volume
 * - Taper weeks: 70% volume
 * - Normal weeks: Progressive 2% increase per week
 */
export function getWeekMultiplier(week: number, totalWeeks: number): number {
  const { recoveryWeek, taperWeek, weeklyProgression } = generationParams.planDurationMultipliers;
  if (isRecoveryWeek(week)) return recoveryWeek;
  if (isTaperWeek(week, totalWeeks)) return taperWeek;
  return 1 + (week * weeklyProgression);
}
