export type FitnessLevel = 'beginner' | 'intermediate' | 'advanced' | 'elite';
export type HyroxGoal = 'finish' | 'compete' | 'podium';
export type WeeklyAvailability = 3 | 4 | 5 | 6 | 7;
export type Gender = 'male' | 'female';
export type HyroxCategory = 'open' | 'pro';

export interface RunningPBs {
  oneKm?: number; // in seconds
  fiveKm?: number; // in seconds
  tenKm?: number; // in seconds
}

export interface HyroxStationTimes {
  skiErg?: number; // in seconds
  sledPush?: number;
  sledPull?: number;
  burpeeBroadJump?: number;
  rowing?: number;
  farmersCarry?: number;
  lunges?: number;
  wallBalls?: number;
}

export interface UserProfile {
  name: string;
  gender: Gender;
  category: HyroxCategory;
  fitnessLevel: FitnessLevel;
  hyroxExperience: number;
  weeklyAvailability: WeeklyAvailability;
  goal: HyroxGoal;
  targetTime?: number;
  weeksUntilRace: number;
  runningPBs?: RunningPBs;
  hyroxPB?: number; // in seconds (total race time)
  stationTimes?: HyroxStationTimes;
}

export interface WorkoutStep {
  name: string;
  duration?: string;
  sets?: number;
  reps?: string;
  distance?: string;
  pace?: string;
  intensity?: 'easy' | 'moderate' | 'hard' | 'max';
  notes?: string;
  rest?: string;
}

export interface WorkoutBlock {
  name: string; // e.g., "Warm-up", "Main Set", "Cool-down"
  steps: WorkoutStep[];
}

export interface Workout {
  id: string;
  day: string;
  type: 'run' | 'strength' | 'hyrox-specific' | 'recovery' | 'rest';
  title: string;
  duration: number;
  description: string;
  exercises?: Exercise[]; // Legacy - keep for backward compat
  blocks?: WorkoutBlock[]; // New detailed structure
  intensity: 'low' | 'moderate' | 'high' | 'max';
  paceGuidance?: string; // For runs: either pace or intensity label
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
