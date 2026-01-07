/**
 * Workout Duration Calculator
 * 
 * Estimates total workout time based on:
 * - Explicit durations (e.g. "10 min")
 * - Sets × reps (estimated effort + rest)
 * - Distance + pace (if known)
 *
 * This is an ESTIMATE, not exact.
 * 
 * How it works:
 * 1. Parses explicit duration strings like "10 min" or "30 sec"
 * 2. Estimates time for sets × reps work (assumes ~3 seconds per rep)
 * 3. Estimates distance work based on exercise type and intensity
 * 4. Handles AMRAP circuits by reading duration from step name
 */

import { WorkoutBlock } from '@/types';

/**
 * Parse a rest/duration string into seconds
 * Examples: "90s" → 90, "2 min" → 120, "2 min 30s" → 150
 */
function parseTimeString(timeStr: string): number {
  let totalSeconds = 0;
  
  // Match minutes
  const minMatch = timeStr.match(/(\d+)\s*min/i);
  if (minMatch) {
    totalSeconds += parseInt(minMatch[1]) * 60;
  }
  
  // Match seconds (various formats: "s", "sec", "seconds")
  const secMatch = timeStr.match(/(\d+)\s*(?:sec|s(?![\w]))/i);
  if (secMatch) {
    totalSeconds += parseInt(secMatch[1]);
  }
  
  // If no matches but has a number, assume seconds
  if (totalSeconds === 0) {
    const numMatch = timeStr.match(/(\d+)/);
    if (numMatch) {
      totalSeconds = parseInt(numMatch[1]);
    }
  }
  
  return totalSeconds;
}

/**
 * Parse distance string to meters
 * Examples: "400m" → 400, "1km" → 1000, "100m" → 100
 */
function parseDistance(distanceStr: string): number {
  const kmMatch = distanceStr.match(/(\d+(?:\.\d+)?)\s*km/i);
  if (kmMatch) {
    return parseFloat(kmMatch[1]) * 1000;
  }
  
  const mMatch = distanceStr.match(/(\d+)\s*m/i);
  if (mMatch) {
    return parseInt(mMatch[1]);
  }
  
  return 0;
}

/**
 * Estimate time for distance work based on exercise type
 * Returns time in minutes
 */
function estimateDistanceTime(
  stepName: string,
  meters: number,
  intensity: string | undefined,
  pace: string | undefined
): number {
  // If pace is provided (e.g., "4:30/km"), use it for accurate calculation
  if (pace) {
    const paceMatch = pace.match(/(\d+):(\d{2})/);
    if (paceMatch) {
      const paceMinutes = parseInt(paceMatch[1]);
      const paceSeconds = parseInt(paceMatch[2]);
      const pacePerKm = paceMinutes + (paceSeconds / 60);
      return (meters / 1000) * pacePerKm;
    }
  }
  
  const nameLower = stepName.toLowerCase();
  
  // Running workouts
  if (nameLower.includes('run') || nameLower.includes('jog')) {
    const isFast = intensity === 'max' || intensity === 'hard' ||
      nameLower.includes('repeat') ||
      nameLower.includes('sprint') ||
      nameLower.includes('interval');
    
    // Fast intervals: ~3:30/km, Easy/recovery: ~6:00/km
    return (meters / 1000) * (isFast ? 3.5 : 6);
  }
  
  // Erg machines (Ski Erg, Rowing)
  if (nameLower.includes('row') || nameLower.includes('ski')) {
    return (meters / 500) * 2; // ~2 min per 500m
  }
  
  // Carries, sleds, lunges
  return (meters / 100) * 1.5; // ~1.5 min per 100m
}

/**
 * Parse reps string to number
 * Handles formats like "10", "12 each leg", "10 each arm"
 */
function parseReps(repsStr: string): number {
  const match = repsStr.match(/(\d+)/);
  return match ? parseInt(match[1]) : 10;
}

/**
 * Estimate total workout duration from blocks
 * Returns duration in minutes (rounded to nearest whole number)
 */
export function estimateWorkoutDuration(blocks: WorkoutBlock[]): number {
  let totalMinutes = 0;

  blocks.forEach(block => {
    block.steps.forEach(step => {
      // 1. Explicit duration (e.g., "10 min", "60 sec")
      if (step.duration) {
        const seconds = parseTimeString(step.duration);
        totalMinutes += seconds / 60;
      }

      // 2. Sets × reps (estimate ~3s per rep + rest between sets)
      if (step.sets && step.reps) {
        const repsPerSet = parseReps(step.reps);
        const restSeconds = step.rest ? parseTimeString(step.rest) : 60;
        const workTime = step.sets * repsPerSet * 3; // ~3s per rep
        const totalRest = step.sets * restSeconds;
        totalMinutes += (workTime + totalRest) / 60;
      }

      // 3. Distance work without sets (single effort)
      if (step.distance && !step.sets) {
        const meters = parseDistance(step.distance);
        if (meters > 0) {
          totalMinutes += estimateDistanceTime(
            step.name,
            meters,
            step.intensity,
            step.pace
          );
        }
      }

      // 4. Circuit steps (AMRAP) - duration is in the step name
      if (step.circuitSteps && step.name.includes('AMRAP')) {
        const amrapMatch = step.name.match(/(\d+)\s*min/i);
        if (amrapMatch) {
          totalMinutes += parseInt(amrapMatch[1]);
        }
      }
    });
  });

  return Math.round(totalMinutes);
}
