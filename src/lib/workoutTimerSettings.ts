export interface WorkoutTimerSettings {
  enabled: boolean;
  durationSec: number;
}

export const WORKOUT_TIMER_SETTINGS_KEY = 'hyrox-workout-timer-settings';

export const DEFAULT_WORKOUT_TIMER_SETTINGS: WorkoutTimerSettings = {
  enabled: true,
  durationSec: 5,
};

const clampDuration = (value: number) => Math.min(10, Math.max(1, Math.round(value)));

export const loadWorkoutTimerSettings = (): WorkoutTimerSettings => {
  if (typeof window === 'undefined') return DEFAULT_WORKOUT_TIMER_SETTINGS;
  try {
    const raw = localStorage.getItem(WORKOUT_TIMER_SETTINGS_KEY);
    if (!raw) return DEFAULT_WORKOUT_TIMER_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<WorkoutTimerSettings> | null;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_WORKOUT_TIMER_SETTINGS;

    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULT_WORKOUT_TIMER_SETTINGS.enabled,
      durationSec:
        typeof parsed.durationSec === 'number'
          ? clampDuration(parsed.durationSec)
          : DEFAULT_WORKOUT_TIMER_SETTINGS.durationSec,
    };
  } catch {
    return DEFAULT_WORKOUT_TIMER_SETTINGS;
  }
};

export const saveWorkoutTimerSettings = (settings: WorkoutTimerSettings) => {
  if (typeof window === 'undefined') return;
  try {
    const payload: WorkoutTimerSettings = {
      enabled: !!settings.enabled,
      durationSec: clampDuration(settings.durationSec),
    };
    localStorage.setItem(WORKOUT_TIMER_SETTINGS_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors
  }
};
