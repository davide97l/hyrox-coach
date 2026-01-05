/**
 * Translation Helpers
 * Centralized utilities for translating workout content
 * Reduces duplication across WorkoutDetailView, WorkoutPlayer, and share components
 */

import { stepNameMap, noteMap, descriptionMap, descriptionTextMap, paceMap, blockNameMap, titleMap, dayMap } from '@/components/WorkoutDetailView';

type TranslateFn = (key: string, params?: Record<string, string | number>) => string;

/**
 * Translate a step name with optional set information
 * Handles AMRAP, Repeat cycle, and fraction suffixes
 */
export function translateStepName(
  name: string,
  t: TranslateFn,
  options?: { forVoice?: boolean; setTotal?: number }
): string {
  let value = name.trim();
  const { forVoice = false, setTotal } = options || {};
  
  // Handle "- SET_LABEL X" suffix for expanded steps
  const setMatch = value.match(/ - SET_LABEL (\d+)$/);
  let setLabelSuffix = '';
  if (setMatch) {
    value = value.replace(/ - SET_LABEL \d+$/, '');
    const setNum = parseInt(setMatch[1], 10);
    if (forVoice && setTotal && setTotal > 1) {
      setLabelSuffix = `, ${t('workout.setOf', { current: setNum, total: setTotal })}`;
    } else if (!forVoice && setTotal && setTotal > 1) {
      setLabelSuffix = ` - ${t('workout.setOf', { current: setNum, total: setTotal })}`;
    } else {
      setLabelSuffix = ` - ${t('workout.set')} ${setMatch[1]}`;
    }
  }
  
  // Handle legacy fraction suffixes like " 1/3"
  const fractionMatch = value.match(/^(.*)\s+(\d+)\/(\d+)$/);
  if (fractionMatch) {
    value = fractionMatch[1];
    const setNum = parseInt(fractionMatch[2], 10);
    const total = parseInt(fractionMatch[3], 10);
    if (forVoice) {
      setLabelSuffix = `, ${t('workout.setOf', { current: setNum, total })}`;
    } else {
      setLabelSuffix = ` - ${t('workout.setOf', { current: setNum, total })}`;
    }
  }

  // Handle special patterns
  if (value.startsWith('AMRAP')) {
    const mins = value.match(/\d+/)?.[0] || '20';
    return t('step.amrap').replace('{n}', mins) + setLabelSuffix;
  }
  if (value.startsWith('Repeat cycle')) {
    const reps = value.match(/×(\d+)/)?.[1] || '3';
    return t('step.repeatCycle').replace('{n}', reps) + setLabelSuffix;
  }

  // Try exact match
  const key = stepNameMap[value];
  if (key) return t(key) + setLabelSuffix;
  
  // Try case-insensitive match
  const found = Object.keys(stepNameMap).find((k) => k.toLowerCase() === value.toLowerCase());
  if (found) return t(stepNameMap[found]) + setLabelSuffix;

  // Fallback: normalize and try substring matches (for variants like "Back Squats:" or "Back Squats (heavy)")
  const normalize = (s: string) => 
    s.trim().replace(/[\u2013\u2014–—:,()]+/g, '').replace(/\s+/g, ' ').toLowerCase();
  const normValue = normalize(value);
  const candidates = Object.keys(stepNameMap).filter((k) => {
    const normKey = normalize(k);
    return normKey === normValue || normValue.includes(normKey) || normKey.includes(normValue);
  });
  // Sort by length descending to prefer longer, more specific matches
  const substringFound = candidates.sort((a, b) => b.length - a.length)[0];
  if (substringFound) return t(stepNameMap[substringFound]) + setLabelSuffix;

  return value + setLabelSuffix;
}

/**
 * Translate a note string
 * Handles special patterns like "unbroken if possible" and AMRAP descriptions
 */
export function translateNote(note: string, t: TranslateFn): string {
  if (!note) return '';
  
  // Handle multi-part notes separated by ' - '
  if (note.includes(' - ')) {
    const parts = note.split(' - ');
    return parts.map(part => {
      const trimmedPart = part.trim();
      // Handle AMRAP description with dynamic rest value
      if (trimmedPart.startsWith('AMRAP_DESC:')) {
        const restSeconds = trimmedPart.split(':')[1];
        return t('step.amrapDescription', { rest: restSeconds });
      }
      if (trimmedPart.includes('unbroken if possible')) {
        return trimmedPart.replace('unbroken if possible', t('note.unbrokenIfPossible'));
      }
      const restMatch = trimmedPart.match(/Complete as many rounds as possible\. Rest (\d+)s between rounds as needed\./);
      if (restMatch) {
        return t('note.completeRoundsRest').replace('{s}', restMatch[1]);
      }
      const key = noteMap[trimmedPart];
      return key ? t(key) : trimmedPart;
    }).join(' - ');
  }
  
  // Handle AMRAP description with dynamic rest value
  if (note.startsWith('AMRAP_DESC:')) {
    const restSeconds = note.split(':')[1];
    return t('step.amrapDescription', { rest: restSeconds });
  }
  
  // Handle inline substitutions
  if (note.includes('unbroken if possible')) {
    return note.replace('unbroken if possible', t('note.unbrokenIfPossible'));
  }
  const restMatch = note.match(/Complete as many rounds as possible\. Rest (\d+)s between rounds as needed\./);
  if (restMatch) {
    return t('note.completeRoundsRest').replace('{s}', restMatch[1]);
  }
  
  // Try direct lookup
  const key = noteMap[note];
  if (key) return t(key);
  return note;
}

/**
 * Translate a description string
 * Handles complex descriptions with multiple parts and fallback lookups
 */
export function translateDescription(desc: string, t: TranslateFn): string {
  if (!desc) return '';

  // Handle AMRAP descriptions with dynamic rest values
  if (desc.startsWith('AMRAP_DESC:')) {
    const restSeconds = desc.split(':')[1];
    return t('step.amrapDescription', { rest: restSeconds });
  }
  const restMatch = desc.match(/Complete as many rounds as possible\. Rest (\d+)s between rounds as needed\./);
  if (restMatch) {
    return t('step.amrapDescription', { rest: restMatch[1] });
  }

  // Try direct lookup first
  const directKey = descriptionTextMap[desc] || descriptionMap[desc] || noteMap[desc];
  if (directKey) return t(directKey);

  /**
   * Translate a single part of a description
   * Tries multiple lookup strategies with fallbacks
   */
  const translatePart = (part: string): string => {
    const trimmed = part.trim();
    
    // Try description/descriptionText/note maps first
    const key = descriptionTextMap[trimmed] || descriptionMap[trimmed] || noteMap[trimmed];
    if (key) return t(key);

    // Case-insensitive fallback
    const foundDesc = Object.keys(descriptionTextMap).find((k) => k.toLowerCase() === trimmed.toLowerCase());
    if (foundDesc) return t(descriptionTextMap[foundDesc]);
    const foundDescMap = Object.keys(descriptionMap).find((k) => k.toLowerCase() === trimmed.toLowerCase());
    if (foundDescMap) return t(descriptionMap[foundDescMap]);
    const foundNote = Object.keys(noteMap).find((k) => k.toLowerCase() === trimmed.toLowerCase());
    if (foundNote) return t(noteMap[foundNote]);

    // Try matching step names (e.g., "jog recovery") which may appear as part of descriptions
    const foundStepName = Object.keys(stepNameMap).find((k) => k.toLowerCase() === trimmed.toLowerCase());
    if (foundStepName) return t(stepNameMap[foundStepName]);

    // Try substring matches: if the text contains a known key, replace that part with translation
    const allKnownKeys = [
      ...Object.keys(descriptionTextMap),
      ...Object.keys(descriptionMap),
      ...Object.keys(noteMap),
      ...Object.keys(stepNameMap)
    ];
    
    for (const known of allKnownKeys) {
      const normKnown = known.trim().toLowerCase();
      if (!normKnown) continue;
      const escaped = known.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
      const wordRegex = new RegExp(`\\b${escaped}\\b`, 'i');
      if (wordRegex.test(trimmed)) {
        const translated = 
          (descriptionTextMap[known] && t(descriptionTextMap[known])) ||
          (descriptionMap[known] && t(descriptionMap[known])) ||
          (noteMap[known] && t(noteMap[known])) ||
          (stepNameMap[known] && t(stepNameMap[known]));
        if (translated) {
          return trimmed.replace(wordRegex, translated);
        }
      }
    }

    return trimmed;
  };

  // Handle multi-part descriptions separated by ' - '
  if (desc.includes(' - ')) {
    return desc
      .split(' - ')
      .map((part) => translatePart(part.trim()))
      .join(' - ');
  }

  return translatePart(desc);
}

/**
 * Translate a block name
 */
export function translateBlockName(name: string | undefined, t: TranslateFn): string {
  if (!name) return '';
  const key = blockNameMap[name];
  return key ? t(key) : name;
}

/**
 * Translate a workout title
 */
export function translateTitle(title: string, t: TranslateFn): string {
  const value = title.trim();
  const key = titleMap[value];
  if (key) return t(key);
  
  // Case-insensitive fallback
  const found = Object.keys(titleMap).find((k) => k.toLowerCase() === value.toLowerCase());
  if (found) return t(titleMap[found]);
  return value;
}

/**
 * Translate a day name
 */
export function translateDay(day: string, t: TranslateFn): string {
  const key = dayMap[day];
  return key ? t(key) : day;
}

/**
 * Translate intensity level
 */
export function translateIntensity(intensity: string, t: TranslateFn): string {
  return t(`intensity.${intensity}`);
}

/**
 * Get pace label for display
 */
export function getPaceLabel(pace: string | undefined, t: TranslateFn): string | null {
  if (!pace) return null;
  const key = paceMap[pace];
  return key ? t(key) : pace;
}
