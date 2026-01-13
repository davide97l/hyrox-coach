import { GeneratedWorkout, StoredGeneratedWorkouts } from '@/types';

const STORAGE_KEY = 'generated_workouts';

function notifyChanged() {
  window.dispatchEvent(new Event('hyrox-generated-workouts-changed'));
}

export function getGeneratedWorkouts(planId: string): GeneratedWorkout[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];
    const data: StoredGeneratedWorkouts = JSON.parse(stored);
    return (data[planId] || []).map(w => ({
      ...w,
      date: w.date ? new Date(w.date) : undefined,
      generatedAt: new Date(w.generatedAt),
    }));
  } catch (e) {
    console.error('Failed to load generated workouts', e);
    return [];
  }
}

export function saveGeneratedWorkout(workout: GeneratedWorkout): void {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const data: StoredGeneratedWorkouts = stored ? JSON.parse(stored) : {};
    if (!data[workout.planId]) {
      data[workout.planId] = [];
    }
    data[workout.planId].push(workout);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    notifyChanged();
  } catch (e) {
    console.error('Failed to save generated workout', e);
  }
}

export function deleteGeneratedWorkout(planId: string, workoutId: string): void {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return;
    const data: StoredGeneratedWorkouts = JSON.parse(stored);
    if (data[planId]) {
      data[planId] = data[planId].filter(w => w.id !== workoutId);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      notifyChanged();
    }
  } catch (e) {
    console.error('Failed to delete generated workout', e);
  }
}

export function getGeneratedWorkoutsForDate(planId: string, date: Date): GeneratedWorkout[] {
  const workouts = getGeneratedWorkouts(planId);
  return workouts.filter(w => {
    if (!w.date) return false;
    const wDate = new Date(w.date);
    return wDate.toDateString() === date.toDateString();
  });
}
