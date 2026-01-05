/**
 * Workout Share Utilities
 * Helper functions for extracting and formatting workout data for share images
 */

import { Workout, WorkoutStep } from '@/types/training';
import { stepNameMap, paceMap } from '@/components/WorkoutDetailView';

/** Translation function type */
type TranslateFn = (key: string, params?: Record<string, string | number>) => string;

/** Exact step names that are considered rest/recovery and should be filtered from share */
const REST_STEP_NAMES = new Set([
  'rest',
  'recovery',
  'active recovery',
  'walk',
  'easy walk',
]);

/** Prefixes that indicate rest/recovery steps */
const REST_PREFIXES = ['rest ', 'recovery '];

/** Keywords that indicate warmup/cooldown to filter */
const WARMUP_COOLDOWN_KEYWORDS = ['stretching', 'stretch', 'foam roll', 'cool-down walk', 'cooldown walk'];

/**
 * Check if a step is a rest/recovery step that should be filtered from share card
 */
function isRestStep(step: WorkoutStep): boolean {
  if (!step.name) return false;
  const name = step.name.trim().toLowerCase();
  
  // Exact matches
  if (REST_STEP_NAMES.has(name)) return true;
  
  // Prefix matches (but allow "Recovery run")
  for (const prefix of REST_PREFIXES) {
    if (name.startsWith(prefix) && !name.includes('run')) return true;
  }
  
  // Keyword matches for warmup/cooldown
  for (const keyword of WARMUP_COOLDOWN_KEYWORDS) {
    if (name.includes(keyword)) return true;
  }
  
  return false;
}

/**
 * Format reps with localization
 * Handles "N each leg/arm" patterns with proper word order for different languages
 */
function formatReps(reps: string | number, t: TranslateFn, language?: string): string {
  if (typeof reps === 'number') {
    const unit = t('workout.reps');
    return language === 'zh' ? `${reps}${unit}` : `${reps} ${unit}`;
  }

  const trimmed = reps.trim();
  
  // Check if it maps to a step name translation
  const key = stepNameMap[trimmed];
  if (key) return t(key);

  // Handle "N each leg" pattern
  const eachLegMatch = trimmed.match(/^(\d+)\s+each leg$/i);
  if (eachLegMatch) {
    const num = eachLegMatch[1];
    const eachLeg = t('workout.eachLeg');
    const unit = t('workout.reps');
    return language === 'zh' ? `${eachLeg}${num}${unit}` : `${num} ${eachLeg}`;
  }

  // Handle "N each arm" pattern
  const eachArmMatch = trimmed.match(/^(\d+)\s+each arm$/i);
  if (eachArmMatch) {
    const num = eachArmMatch[1];
    const eachArm = t('workout.eachArm');
    const unit = t('workout.reps');
    return language === 'zh' ? `${eachArm}${num}${unit}` : `${num} ${eachArm}`;
  }

  // Pure numeric string
  if (/^\d+$/.test(trimmed)) {
    const unit = t('workout.reps');
    return language === 'zh' ? `${trimmed}${unit}` : `${trimmed} ${unit}`;
  }

  // Replace inline English phrases
  return trimmed
    .replace(/each leg/gi, t('workout.eachLeg'))
    .replace(/each arm/gi, t('workout.eachArm'));
}

/**
 * Normalize distance - ensure unit is present (default to meters)
 */
function formatDistance(distance: string): string {
  const d = distance.trim();
  // Already has a unit
  if (/\d+\s*(m|km|kmh|km\/h|miles|mi)\b/i.test(d)) return d;
  // Pure number - assume meters
  if (/^\d+(?:\.\d+)?$/.test(d)) return `${d}m`;
  return d;
}

/**
 * Format duration - translate minute patterns
 */
function formatDuration(duration: string, t: TranslateFn): string {
  const trimmed = duration.trim();
  
  // Check step name mapping
  const key = stepNameMap[trimmed];
  if (key) return t(key);

  // Pattern: "6 min" or "6 min jog"
  const minuteMatch = trimmed.match(/^(\d+(?:\.\d+)?)\s*min\b(.*)$/i);
  if (minuteMatch) {
    const minutes = minuteMatch[1];
    const tail = minuteMatch[2]?.trim() || '';
    const label = t('workout.durationMinutes', { n: minutes });
    return tail ? `${label} ${tail}` : label;
  }

  // Replace bare "min"
  return trimmed.replace(/\bmin\b/gi, t('workout.min'));
}

/**
 * Translate step name using stepNameMap
 */
function translateStepName(name: string, t: TranslateFn): string {
  const trimmed = name.trim();
  
  // Exact match
  const key = stepNameMap[trimmed];
  if (key) return t(key);
  
  // Case-insensitive match
  const found = Object.keys(stepNameMap).find(
    (k) => k.toLowerCase() === trimmed.toLowerCase()
  );
  if (found) return t(stepNameMap[found]);
  
  return trimmed;
}

/**
 * Extract and summarize main workout steps for sharing
 * Filters out rest/recovery/warmup, flattens circuits, groups identical exercises
 * Returns a concise list (max 12 items) suitable for share image display
 * 
 * @param workout - The workout object to extract steps from
 * @param t - Translation function
 * @param language - Language code for proper formatting (word order, etc.)
 * @returns Array of formatted step strings like "4 × 12 reps Walking Lunges"
 */
export function extractMainWorkoutSteps(
  workout: Workout,
  t: (key: string, params?: Record<string, string | number>) => string,
  language?: string
): string[] {
  if (workout.type === 'rest') return [];

  // 1. Select blocks - prioritize "Main" or "Race" blocks
  const blocks = workout.blocks ?? [];
  const mainBlocks = blocks.filter((b) => /main|race/i.test(b.name));
  const selectedBlocks = mainBlocks.length > 0 ? mainBlocks : blocks;

  // 2. Flatten steps from selected blocks
  const rawSteps: WorkoutStep[] = selectedBlocks.flatMap((b) => b.steps || []);
  
  // 3. Flatten circuit steps (expand nested circuitSteps)
  const allSteps: WorkoutStep[] = [];
  for (const step of rawSteps) {
    if (step.circuitSteps?.length) {
      for (const cs of step.circuitSteps) {
        allSteps.push({ ...cs, sets: cs.sets || step.sets });
      }
    } else {
      allSteps.push(step);
    }
  }

  // 4. Fallback to workout.exercises if no steps found
  if (allSteps.length === 0 && workout.exercises?.length) {
    for (const ex of workout.exercises) {
      allSteps.push({
        name: ex.name,
        sets: ex.sets,
        reps: ex.reps,
        duration: ex.duration,
      });
    }
  }

  // 5. Filter out rest/recovery steps
  const filtered = allSteps.filter((step) => {
    if (isRestStep(step)) return false;
    // Keep exercises with sets/reps even if intensity is 'recovery'
    if (step.intensity === 'recovery' && !step.sets && !step.reps) return false;
    return true;
  });

  // 6. Group identical exercises and sum sets
  const groups = new Map<string, { name: string; detail: string; count: number }>();

  for (const step of filtered) {
    // Determine display name
    let displayName = translateStepName(step.name, t);
    
    // For running workouts, prefer pace or intensity over step name
    if (workout.type === 'run') {
      if (step.pace && paceMap[step.pace]) {
        displayName = t(paceMap[step.pace]);
      } else if (step.intensity) {
        displayName = t(`intensity.${step.intensity}`);
      }
    }
    
    // Extract detail: distance > reps > duration
    let detail = '';
    if (step.distance?.trim()) {
      detail = formatDistance(step.distance);
    } else if (step.reps) {
      detail = formatReps(step.reps, t, language);
    } else if (step.duration) {
      detail = formatDuration(step.duration, t);
    }
    
    // Avoid redundancy (e.g., "100m Run" → "100m")
    if (detail && displayName && detail.toLowerCase().includes(displayName.toLowerCase())) {
      detail = detail.replace(new RegExp(displayName, 'gi'), '').trim();
    }

    // Group key includes description to avoid merging different variants
    const descKey = step.description ? `|${step.description}` : '';
    const groupKey = `${displayName}|${detail}${descKey}`;
    const setsToAdd = step.sets && step.sets > 0 ? step.sets : 1;
    
    const existing = groups.get(groupKey);
    if (existing) {
      existing.count += setsToAdd;
    } else {
      groups.set(groupKey, { name: displayName, detail, count: setsToAdd });
    }
  }

  // 7. Format output: "4 × 12 reps Walking Lunges"
  return Array.from(groups.values())
    .map(({ name, detail, count }) => {
      const prefix = count > 1 ? `${count} × ` : '';
      if (detail && name) return `${prefix}${detail} ${name}`;
      return `${prefix}${detail || name}`;
    })
    .filter(Boolean)
    .slice(0, 12);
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
