/**
 * Shared formatting helpers for reps and durations.
 * These are pure helpers and can accept an optional translate function when localization is needed.
 */
import { stepNameMap } from './translationMaps';

export type TranslateFn = (key: string, params?: Record<string, string | number>) => string;

export function formatReps(reps: string | number | undefined, t?: TranslateFn, language?: string): string {
  if (reps == null) return '';
  if (typeof reps === 'number') {
    const unit = t ? t('workout.reps') : 'reps';
    return language === 'zh' ? `${reps}${unit}` : `${reps} ${unit}`;
  }

  const trimmed = reps.trim();
  const key = stepNameMap[trimmed];
  if (key && t) return t(key);

  const eachLegMatch = trimmed.match(/^(\d+)\s+each leg$/i);
  if (eachLegMatch && t) {
    const num = eachLegMatch[1];
    const eachLeg = t('workout.eachLeg');
    const unit = t('workout.reps');
    return language === 'zh' ? `${eachLeg}${num}${unit}` : `${num} ${eachLeg}`;
  }

  const eachArmMatch = trimmed.match(/^(\d+)\s+each arm$/i);
  if (eachArmMatch && t) {
    const num = eachArmMatch[1];
    const eachArm = t('workout.eachArm');
    const unit = t('workout.reps');
    return language === 'zh' ? `${eachArm}${num}${unit}` : `${num} ${eachArm}`;
  }

  if (/^\d+$/.test(trimmed) && t) {
    const unit = t('workout.reps');
    return language === 'zh' ? `${trimmed}${unit}` : `${trimmed} ${unit}`;
  }

  if (t) {
    return trimmed
      .replace(/each leg/gi, t('workout.eachLeg'))
      .replace(/each arm/gi, t('workout.eachArm'));
  }

  return trimmed;
}

export function appendRepUnit(text: string, t?: TranslateFn, language?: string): string {
  const trimmed = text.trim();
  const unit = t ? t('workout.reps') : 'reps';
  const sep = unit.toLowerCase() === 'reps' ? ' ' : '';
  if (/^\d+(\s*-\s*\d+)?$/.test(trimmed)) {
    return `${trimmed}${sep}${unit}`;
  }
  if (/^\d+\s*x$/i.test(trimmed)) {
    return `${trimmed.replace(/x$/i, '').trim()}${sep}${unit}`;
  }
  return trimmed;
}

export function formatDuration(duration: string | undefined, t?: TranslateFn): string {
  if (!duration) return '';
  const trimmed = duration.trim();
  const key = stepNameMap[trimmed];
  if (key && t) return t(key);

  const minuteMatch = trimmed.match(/^(\d+(?:\.\d+)?)\s*min\b(.*)$/i);
  if (minuteMatch && t) {
    const minutes = minuteMatch[1];
    const tail = minuteMatch[2]?.trim() || '';
    const label = t('workout.durationMinutes', { n: minutes });
    return tail ? `${label} ${tail}` : label;
  }

  return t ? trimmed.replace(/\bmin\b/gi, t('workout.min')) : trimmed;
}

export function formatDurationFromSeconds(seconds: number): string {
  if (seconds >= 60) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (secs > 0) return `${mins} min ${secs} sec`;
    return `${mins} min`;
  }
  return `${seconds} sec`;
}

export function formatRestTimeFromSeconds(seconds: number): string {
  if (seconds >= 120) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return secs > 0 ? `${mins} min ${secs}s` : `${mins} min`;
  }
  return `${seconds}s`;
}
