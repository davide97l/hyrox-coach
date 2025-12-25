export type FitnessLevel = 'beginner' | 'intermediate' | 'advanced' | 'elite';
export type HyroxGoal = 'finish' | 'compete' | 'podium';
export type WeeklyAvailability = 3 | 4 | 5 | 6;

export interface UserProfile {
  name: string;
  fitnessLevel: FitnessLevel;
  hyroxExperience: number;
  weeklyAvailability: WeeklyAvailability;
  goal: HyroxGoal;
  targetTime?: number;
  currentRunPace?: number;
  weeksUntilRace: number;
}

export interface Workout {
  id: string;
  day: string;
  type: 'run' | 'strength' | 'hyrox-specific' | 'recovery' | 'rest';
  title: string;
  duration: number;
  description: string;
  exercises?: Exercise[];
  intensity: 'low' | 'moderate' | 'high' | 'max';
}

export interface Exercise {
  name: string;
  sets?: number;
  reps?: string;
  duration?: string;
  notes?: string;
}

export interface TrainingPlan {
  id: string;
  weekNumber: number;
  focus: string;
  workouts: Workout[];
  totalVolume: number;
  notes: string;
}
