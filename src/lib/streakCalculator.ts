import { isSameDay, startOfDay, subDays, isAfter } from 'date-fns';
import { SavedTrainingPlan, Workout, GeneratedWorkout } from '@/types';
import { getGeneratedWorkouts } from '@/lib/generatedWorkoutStorage';

/**
 * Check if a specific date is "completed" for the plan.
 * A day is completed if:
 * 1. It is a REST day (past or today) - unless user added generated workouts?
 * 2. OR All scheduled workouts (plan + generated) for that day are completed.
 */
export function isDayCompleted(
  plan: SavedTrainingPlan,
  date: Date,
  completedMap: Record<string, string>,
  allGeneratedWorkouts?: GeneratedWorkout[]
): boolean {
  const targetDate = startOfDay(date);
  const today = startOfDay(new Date());
  
  // 1. Get Plan Workout for this date
  let planWorkout: Workout | null = null;
  for (const week of plan.weeks) {
    for (const w of week.workouts) {
      if (w.date && isSameDay(w.date, targetDate)) {
        planWorkout = w;
        break;
      }
    }
  }

  // 2. Get Generated Workouts for this date
  const generated = (allGeneratedWorkouts || getGeneratedWorkouts(plan.id)).filter(w => 
    w.date && isSameDay(w.date, targetDate)
  );

  const allWorkouts = [];
  if (planWorkout) allWorkouts.push(planWorkout);
  allWorkouts.push(...generated);

  const isRestDay = planWorkout && planWorkout.type === 'rest';

  // "do not mark future rest days as completed"
  const isFuture = isAfter(targetDate, today);

  if (allWorkouts.length === 0) {
    return false;
  }

  // If it's a rest day AND there are no other workouts -> Completed (unless future).
  if (isRestDay && generated.length === 0) {
    return !isFuture;
  }
  
  const actionableWorkouts = allWorkouts.filter(w => w.type !== 'rest');
  
  if (actionableWorkouts.length === 0) {
    // Only rest workouts exist
    return !isFuture;
  }

  // Check if all actionable workouts are in completedMap
  return actionableWorkouts.every(w => {
    return !!completedMap[w.id];
  });
}

/**
 * Calculate streak based on plan adherence
 */
export function calculatePlanStreak(
  plan: SavedTrainingPlan,
  completedMap: Record<string, string>
): number {
  const today = startOfDay(new Date());
  
  // Optimization: fetch all generated once
  const allGenerated = getGeneratedWorkouts(plan.id);

  // Check today
  const todayCompleted = isDayCompleted(plan, today, completedMap, allGenerated);
  
  let current = today;
  // If today is NOT completed, we start checking from yesterday.
  // Streak = previous days consecutive.
  if (!todayCompleted) {
    current = subDays(today, 1);
  }

  let streak = 0;
  
  // Safety break: look back max 365 days or till plan start
  const planStart = startOfDay(plan.startDate);

  while (true) {
    if (current < planStart) break;
    
    if (isDayCompleted(plan, current, completedMap, allGenerated)) {
      streak++;
      current = subDays(current, 1);
    } else {
      break;
    }
  }

  return streak;
}
