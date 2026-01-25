import { format, startOfDay, subDays } from 'date-fns';

const STORAGE_KEY = 'hyrox-workout-completions';

type CompletionMap = Record<string, string>;
interface StoredWorkoutCompletions {
  [planId: string]: CompletionMap;
}

function notifyChanged() {
  window.dispatchEvent(new Event('hyrox-workout-completions-changed'));
}

function getDateKey(date: Date): string {
  return format(startOfDay(date), 'yyyy-MM-dd');
}

export function getCompletedWorkoutMap(planId: string): CompletionMap {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return {};
    const data: StoredWorkoutCompletions = JSON.parse(stored);
    return data[planId] || {};
  } catch (e) {
    console.error('Failed to load workout completions', e);
    return {};
  }
}

export function isWorkoutCompleted(planId: string, workoutId: string): boolean {
  const map = getCompletedWorkoutMap(planId);
  return Boolean(map[workoutId]);
}

export function markWorkoutCompleted(planId: string, workoutId: string, date: Date): void {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const data: StoredWorkoutCompletions = stored ? JSON.parse(stored) : {};
    if (!data[planId]) {
      data[planId] = {};
    }
    data[planId][workoutId] = getDateKey(date);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    notifyChanged();
  } catch (e) {
    console.error('Failed to save workout completion', e);
  }
}

export function unmarkWorkoutCompleted(planId: string, workoutId: string): void {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return;
    const data: StoredWorkoutCompletions = JSON.parse(stored);
    if (!data[planId]) return;
    delete data[planId][workoutId];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    notifyChanged();
  } catch (e) {
    console.error('Failed to remove workout completion', e);
  }
}

export function getCompletedDates(planId: string): Set<string> {
  const map = getCompletedWorkoutMap(planId);
  return new Set(Object.values(map));
}

export function getWorkoutStreak(planId: string): number {
  const dates = getCompletedDates(planId);
  if (dates.size === 0) return 0;

  const today = startOfDay(new Date());
  const todayKey = getDateKey(today);

  let current = dates.has(todayKey) ? today : startOfDay(subDays(today, 1));
  let streak = 0;

  while (true) {
    const key = getDateKey(current);
    if (!dates.has(key)) break;
    streak += 1;
    current = startOfDay(subDays(current, 1));
  }

  return streak;
}
