import { addDays } from 'date-fns';
import { SavedTrainingPlan } from '@/types/training';

const getLastWorkoutDate = (plan: SavedTrainingPlan) => {
  const lastWeek = plan.weeks[plan.weeks.length - 1];
  if (!lastWeek) {
    return new Date(plan.raceDate);
  }
  const lastWorkoutWithDate = [...lastWeek.workouts].reverse().find((workout) => workout.date);
  return lastWorkoutWithDate?.date ? new Date(lastWorkoutWithDate.date) : new Date(plan.raceDate);
};

export const isPlanArchived = (plan: SavedTrainingPlan) => {
  const today = new Date();
  const lastDay = getLastWorkoutDate(plan);
  return today > addDays(lastDay, 1);
};

export const classifyTrainingPlans = (plans: SavedTrainingPlan[]) => {
  const activePlans: SavedTrainingPlan[] = [];
  const archivedPlans: SavedTrainingPlan[] = [];

  plans.forEach((plan) => {
    if (isPlanArchived(plan)) {
      archivedPlans.push(plan);
    } else {
      activePlans.push(plan);
    }
  });

  return { activePlans, archivedPlans };
};
