/**
 * React hook providing commonly used workout translation helpers.
 * Eliminates duplicated translation logic across WorkoutCard, WorkoutDetailView, WorkoutPlayer.
 */
import { useMemo } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  translateTitle as helperTranslateTitle,
  translateDescription as helperTranslateDescription,
  translateDay as helperTranslateDay,
  translateIntensity as helperTranslateIntensity,
  translateStepName as helperTranslateStepName,
  translateBlockName as helperTranslateBlockName,
  getPaceLabel as helperGetPaceLabel,
} from '@/lib/translationHelpers';

export interface WorkoutTranslations {
  /** Translate workout title using titleMap */
  translateTitle: (title: string) => string;
  /** Translate workout/step description using descriptionMap */
  translateDescription: (desc: string) => string;
  /** Translate day name using dayMap */
  translateDay: (day: string) => string;
  /** Translate intensity key (low/moderate/high/max) */
  translateIntensity: (intensity: string) => string;
  /** Translate step name using stepNameMap */
  translateStepName: (name: string, options?: { forVoice?: boolean; setTotal?: number }) => string;
  /** Translate block name using blockNameMap */
  translateBlockName: (name: string | undefined) => string;
  /** Get translated pace label */
  getPaceLabel: (pace: string | undefined) => string | null;
  /** Intensity labels object for quick lookup */
  intensityLabels: Record<string, string>;
  /** Format duration string to localized version */
  formatDuration: (duration: string | undefined) => string;
  /** Format reps with unit */
  formatReps: (reps: string | undefined) => string;
}

/**
 * Hook that provides memoized translation functions for workout UI.
 * Reduces boilerplate across workout components.
 */
export function useWorkoutTranslations(): WorkoutTranslations {
  const { t } = useLanguage();

  return useMemo(() => {
    const translateTitle = (title: string) => helperTranslateTitle(title, t);
    const translateDescription = (desc: string) => helperTranslateDescription(desc, t);
    const translateDay = (day: string) => helperTranslateDay(day, t);
    const translateIntensity = (intensity: string) => helperTranslateIntensity(intensity, t);
    const translateStepName = (name: string, options?: { forVoice?: boolean; setTotal?: number }) =>
      helperTranslateStepName(name, t, options);
    const translateBlockName = (name: string | undefined) => helperTranslateBlockName(name, t);
    const getPaceLabel = (pace: string | undefined) => helperGetPaceLabel(pace, t);

    const intensityLabels: Record<string, string> = {
      low: t('intensity.low'),
      moderate: t('intensity.moderate'),
      high: t('intensity.high'),
      max: t('intensity.max'),
    };

    const formatDuration = (duration: string | undefined): string => {
      if (!duration) return '';
      const minMatch = duration.match(/(\d+)\s*min/i);
      if (minMatch) {
        return t('workout.durationMinutes', { n: parseInt(minMatch[1]) });
      }
      const secMatch = duration.match(/(\d+)\s*(?:s|sec)/i);
      if (secMatch) {
        return t('workout.durationSeconds', { n: parseInt(secMatch[1]) });
      }
      return duration;
    };

    const formatReps = (reps: string | undefined): string => {
      if (!reps) return '';
      const eachLegMatch = reps.match(/(\d+)\s*each\s*leg/i);
      if (eachLegMatch) {
        return t('workout.repsEachLeg', { n: parseInt(eachLegMatch[1]) });
      }
      const eachArmMatch = reps.match(/(\d+)\s*each\s*arm/i);
      if (eachArmMatch) {
        return t('workout.repsEachArm', { n: parseInt(eachArmMatch[1]) });
      }
      const eachSideMatch = reps.match(/(\d+)\s*each\s*side/i);
      if (eachSideMatch) {
        return t('workout.repsEachSide', { n: parseInt(eachSideMatch[1]) });
      }
      return reps;
    };

    return {
      translateTitle,
      translateDescription,
      translateDay,
      translateIntensity,
      translateStepName,
      translateBlockName,
      getPaceLabel,
      intensityLabels,
      formatDuration,
      formatReps,
    };
  }, [t]);
}
