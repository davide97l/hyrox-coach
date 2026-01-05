/**
 * Workout Share Utilities
 * Helper functions for workout share feature
 */

import { Workout, WorkoutStep } from '@/types/training';
import { stepNameMap, paceMap } from '@/components/WorkoutDetailView';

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
function formatReps(reps: string | number, t: (key: string) => string, language?: string): string {
  // If reps is a string mapping to a step name key, use translation
  if (typeof reps === 'string') {
    const trimmed = reps.trim();
    const key = stepNameMap[trimmed];
    if (key) return t(key);

    // Patterns like '12 each leg' or '12 each arm' — localize ordering/words
    const eachLegMatch = trimmed.match(/^(\d+)\s+each leg$/i);
    if (eachLegMatch) {
      const num = eachLegMatch[1];
      const eachLeg = t('workout.eachLeg');
      const unit = t('workout.reps');
      if (eachLeg.toLowerCase() !== 'each leg') {
        const sep = language === 'zh' ? '' : ' ';
        return `${eachLeg}${num}${sep}${unit}`;
      }
      return `${num} ${eachLeg}`;
    }

    const eachArmMatch = trimmed.match(/^(\d+)\s+each arm$/i);
    if (eachArmMatch) {
      const num = eachArmMatch[1];
      const eachArm = t('workout.eachArm');
      const unit = t('workout.reps');
      if (eachArm.toLowerCase() !== 'each arm') {
        const sep = language === 'zh' ? '' : ' ';
        return `${eachArm}${num}${sep}${unit}`;
      }
      return `${num} ${eachArm}`;
    }

    // If it's purely numeric in string form, append localized "reps/times"
    if (/^\d+$/.test(trimmed)) {
      const unit = t('workout.reps');
      const sep = language === 'zh' ? '' : ' ';
      return `${trimmed}${sep}${unit}`;
    }

    // Replace inline English phrases
    return trimmed.replace(/each leg/gi, t('workout.eachLeg')).replace(/each arm/gi, t('workout.eachArm'));
  }

  // For numeric reps, append localized "reps/times"
  const unit = t('workout.reps');
  const sep = language === 'zh' ? '' : ' ';
  return `${reps}${sep}${unit}`;
}

/**
 * Normalize distance strings by ensuring a unit is present.
 * If the distance is numeric-only (e.g. "250"), append "m" (meters).
 */
function formatDistance(distance: string): string {
  const d = distance.trim();
  // Already contains a unit like m, km, km/h, etc. — keep as-is
  if (/\d+\s*(m|km|kmh|km\/h|miles|mi)\b/i.test(d)) return d;
  // Pure number — assume meters
  if (/^\d+(?:\.\d+)?$/.test(d)) return `${d}m`;
  return d;
}

/**
 * Format duration string
 */
function formatDuration(duration: string, t: (key: string) => string): string {
  const trimmed = duration.trim();
  const key = stepNameMap[trimmed];
  if (key) return t(key);

  // Pattern: "6 min" or "6 min jog" -> translate minutes and keep tail
  const minuteMatch = trimmed.match(/^(\d+(?:\.\d+)?)\s*min\b(.*)$/i);
  if (minuteMatch) {
    const minutes = minuteMatch[1];
    const tail = minuteMatch[2] ? minuteMatch[2].trim() : '';
    const minutesLabel = t('workout.durationMinutes', { n: minutes });
    return tail ? `${minutesLabel} ${tail}` : minutesLabel;
  }

  // Fallback: replace bare "min" with localized unit
  return trimmed.replace(/\bmin\b/gi, t('workout.min'));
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
  t: (key: string, params?: Record<string, string | number>) => string,
  language?: string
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
    // Determine the display name. For running workouts, prefer pace then intensity.
    let translatedName = translateStepName(step.name, t);
    if (workout.type === 'run') {
      if (step.pace) {
        translatedName = paceMap[step.pace] ? t(paceMap[step.pace]) : step.pace;
      } else if (step.intensity) {
        translatedName = t(`intensity.${step.intensity}`);
      }
    }
    
    // Extract detail (distance, reps, or duration)
    let detail = '';
    if (step.distance && step.distance.trim().length > 0) {
      detail = formatDistance(step.distance);
    } else if (step.reps) {
      detail = formatReps(step.reps, t, language);
    } else if (step.duration) {
      detail = formatDuration(step.duration, t);
    }
    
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
