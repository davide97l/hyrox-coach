/**
 * Shared formatting helpers for time, reps, and distance.
 * ONE function per category, all support optional translation.
 */

export type TranslateFn = (key: string, params?: Record<string, string | number>) => string;

export interface ParseTimeOptions {
  defaultUnit?: 'seconds' | 'minutes';
}

/**
 * Parse common workout time formats into total seconds.
 * Supports:
 * - "90s", "90 sec"
 * - "2 min", "2min", "2 min 30s", "2min30s"
 * - "1:30" (mm:ss)
 * - "1 min hard / 1 min easy" (sums both sides)
 */
export function parseTimeToSeconds(
  value?: string | number | null,
  options?: ParseTimeOptions
): number | null {
  if (value === undefined || value === null) return null;

  const defaultUnit = options?.defaultUnit ?? 'seconds';

  if (typeof value === 'number') {
    if (Number.isNaN(value)) return null;
    return Math.round(defaultUnit === 'minutes' ? value * 60 : value);
  }

  const raw = value.trim();
  if (!raw) return null;
  const lower = raw.toLowerCase();

  // Handle compound interval strings like "1 min hard / 1 min easy"
  if (lower.includes('/')) {
    const parts = lower
      .split('/')
      .map((part) => parseTimeToSeconds(part, { defaultUnit }))
      .filter((n): n is number => typeof n === 'number' && !Number.isNaN(n));
    if (parts.length > 0) return parts.reduce((sum, part) => sum + part, 0);
  }

  // Handle mm:ss
  const colonMatch = lower.match(/(\d+)\s*:\s*(\d{1,2})/);
  if (colonMatch) {
    const mins = parseInt(colonMatch[1], 10);
    const secs = parseInt(colonMatch[2], 10);
    return mins * 60 + secs;
  }

  let totalSeconds = 0;
  let matchedUnit = false;

  const minMatches = lower.matchAll(/(\d+(?:\.\d+)?)\s*(?:m|min|mins|minute|minutes)\b/g);
  for (const match of minMatches) {
    totalSeconds += Math.round(parseFloat(match[1]) * 60);
    matchedUnit = true;
  }

  const secMatches = lower.matchAll(/(\d+(?:\.\d+)?)\s*(?:s|sec|secs|second|seconds)\b/g);
  for (const match of secMatches) {
    totalSeconds += Math.round(parseFloat(match[1]));
    matchedUnit = true;
  }

  if (matchedUnit) return totalSeconds;

  // Fallback: first number only
  const numMatch = lower.match(/(\d+(?:\.\d+)?)/);
  if (!numMatch) return null;
  const parsed = parseFloat(numMatch[1]);
  if (Number.isNaN(parsed)) return null;
  return Math.round(defaultUnit === 'minutes' ? parsed * 60 : parsed);
}

// ============================================================================
// TIME FORMATTING
// ============================================================================

/**
 * Format a time value into a compact human-readable string.
 *
 * Accepts:
 * - seconds as number (e.g. 90)
 * - minutes + seconds as object (e.g. { minutes: 1, seconds: 30 })
 * - string duration (e.g. "10 min", "90s") — passed through or localized
 *
 * Output format: "1min 30s", "2min", "45s"
 *
 * @example
 * formatTime(90)                    // "1min 30s"
 * formatTime(120)                   // "2min"
 * formatTime({ minutes: 5 })        // "5min"
 * formatTime("10 min", t)           // localized "10分钟" (zh)
 * formatTime(undefined)             // undefined
 */
export function formatTime(
  value?: number | string | { minutes?: number; seconds?: number },
  t?: TranslateFn
): string | undefined {
  if (value === undefined || value === null) return undefined;

  // String input - localize if translator provided
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return undefined;

    // Parse and re-format for consistency
    const parsedSeconds = parseTimeToSeconds(trimmed, { defaultUnit: 'seconds' });
    if (parsedSeconds !== null) {
      const totalSecs = parsedSeconds;
      return formatTimeFromSeconds(totalSecs, t);
    }

    // Can't parse - return as-is or try translation
    if (t) {
      return trimmed.replace(/\bmin\b/gi, t('workout.min'));
    }
    return trimmed;
  }

  // Object with minutes/seconds
  if (typeof value === 'object') {
    const { minutes = 0, seconds = 0 } = value;
    if (minutes === 0 && seconds === 0) return undefined;
    const totalSecs = minutes * 60 + seconds;
    return formatTimeFromSeconds(totalSecs, t);
  }

  // Number (seconds)
  return formatTimeFromSeconds(value, t);
}

/** Internal: format seconds to "Xmin Ys" or "Xs" */
function formatTimeFromSeconds(seconds: number, t?: TranslateFn): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;

  if (t) {
    if (mins === 0) return t('workout.durationSeconds', { n: secs });
    if (secs === 0) return t('workout.durationMinutes', { n: mins });
    return `${t('workout.durationMinutes', { n: mins })} ${t('workout.durationSeconds', { n: secs })}`;
  }

  if (mins === 0) return `${secs}s`;
  if (secs === 0) return `${mins}min`;
  return `${mins}min ${secs}s`;
}

// ============================================================================
// REPS FORMATTING
// ============================================================================

/**
 * Format a reps value into a human-readable string with unit.
 *
 * Handles numbers, "each leg/arm/side" patterns, ranges, and shorthand.
 *
 * @example
 * formatReps(12)                    // "12 reps"
 * formatReps(12, t, 'zh')           // "12次"
 * formatReps("10 each leg", t)      // localized
 * formatReps("8-12")                // "8-12 reps"
 * formatReps(undefined)             // ""
 */
export function formatReps(
  reps: string | number | undefined,
  t?: TranslateFn,
  language?: string
): string {
  if (reps == null) return '';

  // Numeric reps
  if (typeof reps === 'number') {
    const unit = t ? t('workout.reps') : 'reps';
    return language === 'zh' ? `${reps}${unit}` : `${reps} ${unit}`;
  }

  const trimmed = reps.trim();
  if (!trimmed) return '';

  // "X each leg" pattern
  const eachLegMatch = trimmed.match(/^(\d+)\s+each\s+leg$/i);
  if (eachLegMatch) {
    const num = eachLegMatch[1];
    if (t) {
      const eachLeg = t('workout.eachLeg');
      const unit = t('workout.reps');
      return language === 'zh' ? `${eachLeg}${num}${unit}` : `${num} ${eachLeg}`;
    }
    return trimmed;
  }

  // "X each arm" pattern
  const eachArmMatch = trimmed.match(/^(\d+)\s+each\s+arm$/i);
  if (eachArmMatch) {
    const num = eachArmMatch[1];
    if (t) {
      const eachArm = t('workout.eachArm');
      const unit = t('workout.reps');
      return language === 'zh' ? `${eachArm}${num}${unit}` : `${num} ${eachArm}`;
    }
    return trimmed;
  }

  // "X each side" pattern
  const eachSideMatch = trimmed.match(/^(\d+)\s+each\s+side$/i);
  if (eachSideMatch) {
    const num = eachSideMatch[1];
    if (t) {
      const eachSide = t('workout.eachSide');
      const unit = t('workout.reps');
      return language === 'zh' ? `${eachSide}${num}${unit}` : `${num} ${eachSide}`;
    }
    return trimmed;
  }

  // Pure number string - add unit
  if (/^\d+$/.test(trimmed)) {
    const unit = t ? t('workout.reps') : 'reps';
    return language === 'zh' ? `${trimmed}${unit}` : `${trimmed} ${unit}`;
  }

  // Range like "8-12" - add unit
  if (/^\d+\s*-\s*\d+$/.test(trimmed)) {
    const unit = t ? t('workout.reps') : 'reps';
    return language === 'zh' ? `${trimmed}${unit}` : `${trimmed} ${unit}`;
  }

  // "8 x" shorthand - strip x and add unit
  if (/^\d+\s*x$/i.test(trimmed)) {
    const num = trimmed.replace(/x$/i, '').trim();
    const unit = t ? t('workout.reps') : 'reps';
    return language === 'zh' ? `${num}${unit}` : `${num} ${unit}`;
  }

  // Replace inline "each leg/arm/side" if translator available
  if (t) {
    return trimmed
      .replace(/each leg/gi, t('workout.eachLeg'))
      .replace(/each arm/gi, t('workout.eachArm'))
      .replace(/each side/gi, t('workout.eachSide'));
  }

  return trimmed;
}

// ============================================================================
// DISTANCE FORMATTING
// ============================================================================

/**
 * Format a distance value into a human-readable string.
 *
 * Accepts meters as number or string with unit. Converts to km when >= 1000m and evenly divisible.
 *
 * @example
 * formatDistance(1000)              // "1km"
 * formatDistance(400)               // "400m"
 * formatDistance("1.5km")           // "1.5km"
 * formatDistance(undefined)         // undefined
 */
export function formatDistance(
  distance?: number | string,
  _t?: TranslateFn
): string | undefined {
  if (distance === undefined || distance === null) return undefined;

  // String - normalize and return
  if (typeof distance === 'string') {
    const trimmed = distance.trim();
    if (!trimmed) return undefined;

    // Already has a unit - return as-is
    if (/\d+\s*(m|km)\b/i.test(trimmed)) return trimmed;

    // Pure number string - treat as meters
    if (/^\d+(?:\.\d+)?$/.test(trimmed)) {
      return formatDistanceFromMeters(parseFloat(trimmed));
    }

    return trimmed;
  }

  // Number - format from meters
  return formatDistanceFromMeters(distance);
}

/** Internal: format meters to "Xkm" or "Xm" */
function formatDistanceFromMeters(meters: number): string {
  if (meters >= 1000 && meters % 1000 === 0) {
    return `${meters / 1000}km`;
  }
  return `${meters}m`;
}

/**
 * Format a distance string for speech/voice output.
 *
 * Accepts short unit forms like "1.5km" or "400m" and returns a localized
 * spoken-friendly string (e.g. "1.5 km" or "400 m" in English, "1.5 公里" or "400 米" in Chinese).
 */
export function formatDistanceForSpeech(distance: string | undefined, language: string): string | undefined {
  if (!distance) return distance;
  const d = distance.trim();
  const kmMatch = d.match(/([\d.]+)\s*km/i);
  const mMatch = d.match(/([\d.]+)\s*m\b/i);
  if (language === 'zh') {
    if (kmMatch) return `${kmMatch[1]} 公里`;
    if (mMatch) return `${mMatch[1]} 米`;
    return d;
  }
  // English / fallback: keep short unit but spaced for clarity
  if (kmMatch) return `${kmMatch[1]} km`;
  if (mMatch) return `${mMatch[1]} m`;
  return d;
}
