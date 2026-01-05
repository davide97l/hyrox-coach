/**
 * Workout Share Utilities
 * Helper functions for workout share feature
 */

import { Workout, WorkoutStep } from '@/types/training';
import { stepNameMap } from '@/components/WorkoutDetailView';

/**
 * Check if a step is a rest/recovery step
 */
function isRestStep(step: WorkoutStep): boolean {
  if (!step.name) return false;
  const name = step.name.toLowerCase();
  return (
    name.includes('rest') ||
    name.includes('recovery') ||
    name.includes('walk') ||
    name.includes('stretch') ||
    name.includes('foam roll')
  );
}

/**
 * Format reps string
 */
function formatReps(reps: string | number, t: (key: string) => string): string {
  if (typeof reps === 'string') {
    const key = stepNameMap[reps.trim()];
    return key ? t(key) : reps;
  }
  return String(reps);
}

/**
 * Format duration string
 */
function formatDuration(duration: string, t: (key: string) => string): string {
  const key = stepNameMap[duration.trim()];
  return key ? t(key) : duration;
}

/**
 * Translate step name using translation function
 */
function translateStepName(name: string, t: (key: string) => string): string {
  const trimmed = name.trim();
  const key = stepNameMap[trimmed];
  if (key) return t(key);
  
  const found = Object.keys(stepNameMap).find((k) => k.toLowerCase() === trimmed.toLowerCase());
  if (found) return t(stepNameMap[found]);
  
  return trimmed;
}

/**
 * Extract and summarize main workout steps for sharing
 * Filters out rest/recovery, flattens circuits, and groups identical exercises
 */
export function extractMainWorkoutSteps(
  workout: Workout,
  t: (key: string, params?: Record<string, string | number>) => string
): string[] {
  if (workout.type === 'rest') return [];

  const blocks = workout.blocks ?? [];
  
  // Prioritize main/race blocks, fallback to all blocks
  let mainBlocks = blocks.filter((block) => /main|race/i.test(block.name));
  if (mainBlocks.length === 0 && blocks.length > 0) {
    mainBlocks = blocks;
  }

  // Flatten all steps from blocks
  const rawSteps: WorkoutStep[] = mainBlocks.flatMap((block) => block.steps || []);
  
  // Flatten circuit steps
  const steps: WorkoutStep[] = [];
  rawSteps.forEach((step) => {
    if (step.circuitSteps && step.circuitSteps.length > 0) {
      step.circuitSteps.forEach((cs) => {
        steps.push({
          ...cs,
          sets: cs.sets || step.sets, // Inherit parent sets if not specified
        });
      });
    } else {
      steps.push(step);
    }
  });

  // Fallback to exercises if no steps
  if (steps.length === 0 && workout.exercises && workout.exercises.length > 0) {
    workout.exercises.forEach((exercise) => {
      steps.push({
        name: exercise.name,
        sets: exercise.sets,
        reps: exercise.reps,
        duration: exercise.duration,
      });
    });
  }

  // Filter out rest and recovery steps
  const filtered = steps.filter((step) => {
    if (isRestStep(step)) return false;
    if (step.intensity === 'recovery') return false;
    return true;
  });

  // Group identical exercises and count sets
  const groups = new Map<string, { name: string; detail: string; count: number }>();

  filtered.forEach((step) => {
    const translatedName = translateStepName(step.name, t);
    
    // Extract detail (distance, reps, or duration)
    let detail = step.distance?.trim()
      || (step.reps ? formatReps(step.reps, t) : '')
      || (step.duration ? formatDuration(step.duration, t) : '');
    
    // Remove name from detail if it's already included (e.g., "100m Run" → "100m")
    if (detail && translatedName && detail.toLowerCase().includes(translatedName.toLowerCase())) {
      detail = detail.replace(new RegExp(translatedName, 'gi'), '').trim();
    }

    const key = `${translatedName}|${detail}`;
    const countToAdd = step.sets && step.sets > 0 ? step.sets : 1;
    
    const existing = groups.get(key);
    if (existing) {
      existing.count += countToAdd;
    } else {
      groups.set(key, { name: translatedName, detail, count: countToAdd });
    }
  });

  // Format output: "4 × 100m Run"
  return Array.from(groups.values())
    .map(({ name, detail, count }) => {
      const prefix = count > 1 ? `${count} × ` : '';
      
      if (detail && name) {
        return `${prefix}${detail} ${name}`;
      }
      
      return prefix ? `${prefix}${detail || name}` : (detail || name);
    })
    .filter(Boolean)
    .slice(0, 12); // Limit to 12 steps for display
}

/**
 * Format workout date or day for display
 */
export function formatWorkoutDate(
  workout: Workout,
  translateDay: (day: string) => string,
  locale?: string
): string {
  if (workout.date) {
    const dateObj = new Date(workout.date);
    if (!isNaN(dateObj.getTime())) {
      // Use Intl.DateTimeFormat with the provided locale so the app language
      // can control month/day names. Fallback to runtime default if locale not provided.
      try {
        return new Intl.DateTimeFormat(locale || undefined, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }).format(dateObj);
      } catch (e) {
        return dateObj.toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });
      }
    }
  }
  return translateDay(workout.day);
}
